package com.mfb.lending.module.integration.corebanking;

import java.math.BigDecimal;
import java.net.ConnectException;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.MissingNode;
import com.mfb.lending.common.correlation.CorrelationIds;
import com.mfb.lending.common.security.OutboundEndpoint;
import com.mfb.lending.config.CoreBankingProperties;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

/**
 * Apache Fineract 1.15 client. Customer, loan, and transaction identities are Fineract external ids
 * so a repeated instruction reads the existing resource instead of posting it again.
 */
public class FineractCoreBankingClient implements CoreBankingClient {

    private static final String TENANT_HEADER = "Fineract-Platform-TenantId";

    private final CoreBankingProperties properties;
    private final ObjectMapper objectMapper;
    private final RestClient client;
    private final DateTimeFormatter dates;
    private final ZoneId zone;
    private volatile JsonNode loanProduct;

    public FineractCoreBankingClient(CoreBankingProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        CoreBankingProperties.Fineract fineract = properties.getFineract();
        this.dates = DateTimeFormatter.ofPattern(fineract.getDateFormat(), Locale.ENGLISH);
        this.zone = ZoneId.of(fineract.getZone());
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
                FineractServerTrust.httpClient(properties.getTrustCertificate(), properties.getConnectTimeout()));
        factory.setReadTimeout(properties.getRequestTimeout());
        this.client = RestClient.builder()
                .baseUrl(OutboundEndpoint.requireBaseUrl(properties.getBaseUrl()))
                .requestFactory(factory)
                .build();
    }

    @Override
    public CoreTransportResponse exchange(CoreTransportRequest request) {
        try {
            return switch (request.operation()) {
                case FIND_CUSTOMER, VERIFY_CUSTOMER -> findCustomer(request);
                case CREATE_CUSTOMER -> createCustomer(request);
                case LIST_ACCOUNTS -> listAccounts(request);
                case VALIDATE_ACCOUNT, ACCOUNT_STATUS -> account(request, false);
                case ENQUIRE_BALANCE -> account(request, true);
                case CREATE_LOAN_ACCOUNT -> createLoan(request);
                case GET_LOAN_ACCOUNT, LOAN_ACCOUNT_STATUS -> readLoan(request);
                case SUBMIT_DISBURSEMENT -> disburse(request);
                case SUBMIT_REPAYMENT -> repay(request);
                case REVERSAL -> reverse(request);
                case DISBURSEMENT_STATUS, REPAYMENT_STATUS, TRANSACTION_REFERENCE -> postingStatus(request);
                case TRANSACTION_POSTINGS, GL_TRANSACTIONS -> journals(request);
            };
        } catch (BusinessRejection ex) {
            return new CoreTransportResponse(CoreOutcome.REJECTED, null, ex.getMessage(), Map.of());
        } catch (HttpFailure ex) {
            throw mapHttp(ex);
        }
    }

    private CoreTransportResponse findCustomer(CoreTransportRequest request) {
        String reference = required(request, "customerReference");
        Optional<JsonNode> client = clientByExternalId(reference);
        if (client.isEmpty()) {
            return new CoreTransportResponse(CoreOutcome.NOT_FOUND, null, "Fineract client was not found", Map.of());
        }
        return customer(client.get());
    }

    private CoreTransportResponse createCustomer(CoreTransportRequest request) {
        String reference = required(request, "customerReference");
        if (reference.length() > 100) {
            return rejected("customerReference is longer than Fineract allows");
        }
        Optional<JsonNode> existing = clientByExternalId(reference);
        if (existing.isPresent()) {
            return customer(existing.get());
        }
        String today = today();
        Map<String, Object> body = dated();
        body.put("officeId", properties.getFineract().getOfficeId());
        body.put("legalFormId", properties.getFineract().getLegalFormId());
        body.put("firstname", "Customer");
        body.put("lastname", reference.length() > 50 ? reference.substring(0, 50) : reference);
        body.put("externalId", reference);
        body.put("active", true);
        body.put("activationDate", today);
        body.put("submittedOnDate", today);
        try {
            send("POST", "/clients", Map.of(), body);
        } catch (HttpFailure ex) {
            if (!duplicate(ex)) {
                throw ex;
            }
        }
        return clientByExternalId(reference)
                .map(this::customer)
                .orElseGet(() -> rejected("Fineract did not return the client"));
    }

    private CoreTransportResponse listAccounts(CoreTransportRequest request) {
        JsonNode client = clientByExternalId(required(request, "customerReference"))
                .orElse(null);
        if (client == null) {
            return new CoreTransportResponse(CoreOutcome.NOT_FOUND, null, "Fineract client was not found", Map.of());
        }
        JsonNode accounts = send("GET", "/clients/" + client.path("id").asLong() + "/accounts", Map.of(), null);
        List<Map<String, Object>> rows = new ArrayList<>();
        addAccounts(rows, accounts.path("savingsAccounts"));
        addAccounts(rows, accounts.path("loanAccounts"));
        return new CoreTransportResponse(CoreOutcome.SUCCESSFUL, null, "Fineract accounts", Map.of("accounts", rows));
    }

    private CoreTransportResponse account(CoreTransportRequest request, boolean balance) {
        String accountReference = required(request, "accountReference");
        Long id = longOrNull(accountReference);
        if (id == null) {
            return new CoreTransportResponse(CoreOutcome.NOT_FOUND, null, "Fineract account was not found", Map.of());
        }
        Optional<JsonNode> savings = getOptional("/savingsaccounts/" + id);
        if (savings.isPresent()) {
            return balance ? balance(savings.get(), "summary", "accountBalance") : accountView(savings.get());
        }
        Optional<JsonNode> loan = getOptional("/loans/" + id);
        if (loan.isPresent()) {
            return balance ? balance(loan.get(), "summary", "totalOutstanding") : accountView(loan.get());
        }
        return new CoreTransportResponse(CoreOutcome.NOT_FOUND, null, "Fineract account was not found", Map.of());
    }

    private CoreTransportResponse createLoan(CoreTransportRequest request) {
        String reference = required(request, "transactionReference");
        Optional<JsonNode> existing = loanByExternalId(reference);
        JsonNode loan = existing.orElseGet(() -> submitLoan(request, reference));
        loan = approveIfPending(loan, amount(request));
        return loanView(loan);
    }

    private JsonNode submitLoan(CoreTransportRequest request, String reference) {
        if (reference.length() > 100) {
            throw new BusinessRejection("transactionReference is longer than Fineract allows");
        }
        JsonNode client = clientByExternalId(required(request, "customerReference"))
                .orElseThrow(() -> new BusinessRejection("Fineract client was not found"));
        JsonNode product = loanProduct();
        String currency = product.path("currency").path("code").asText("");
        String requested = text(request, "currencyCode");
        if (!currency.isBlank() && requested != null && !currency.equalsIgnoreCase(requested)) {
            throw new BusinessRejection("Fineract loan product currency is " + currency);
        }
        int repayments = positive(product, "numberOfRepayments", 12);
        int every = positive(product, "repaymentEvery", 1);
        int frequency = codeId(product, "repaymentFrequencyType", 2);
        String today = today();
        Map<String, Object> body = dated();
        body.put("clientId", client.path("id").asLong());
        body.put("productId", properties.getFineract().getLoanProductId());
        body.put("principal", amount(request));
        body.put("loanType", "individual");
        body.put("loanTermFrequency", repayments * every);
        body.put("loanTermFrequencyType", frequency);
        body.put("numberOfRepayments", repayments);
        body.put("repaymentEvery", every);
        body.put("repaymentFrequencyType", frequency);
        body.put("interestRatePerPeriod", product.path("interestRatePerPeriod").isNumber()
                ? product.path("interestRatePerPeriod").decimalValue()
                : BigDecimal.ZERO);
        body.put("amortizationType", codeId(product, "amortizationType", 1));
        body.put("interestType", codeId(product, "interestType", 0));
        body.put("interestCalculationPeriodType", codeId(product, "interestCalculationPeriodType", 1));
        body.put("transactionProcessingStrategyCode", product.path("transactionProcessingStrategyCode").asText("mifos-standard-strategy"));
        body.put("expectedDisbursementDate", today);
        body.put("submittedOnDate", today);
        body.put("externalId", reference);
        try {
            send("POST", "/loans", Map.of(), body);
        } catch (HttpFailure ex) {
            if (!duplicate(ex)) {
                throw ex;
            }
        }
        return loanByExternalId(reference).orElseThrow(() -> new BusinessRejection("Fineract did not return the loan"));
    }

    private JsonNode approveIfPending(JsonNode loan, BigDecimal amount) {
        if (!pendingApproval(loan)) {
            return loan;
        }
        String today = today();
        Map<String, Object> body = dated();
        body.put("approvedOnDate", today);
        body.put("expectedDisbursementDate", today);
        body.put("approvedLoanAmount", amount);
        send("POST", "/loans/" + loan.path("id").asLong(), Map.of("command", "approve"), body);
        return loanByExternalId(loan.path("externalId").asText()).orElse(loan);
    }

    private CoreTransportResponse readLoan(CoreTransportRequest request) {
        Optional<JsonNode> loan = locateLoan(request);
        if (loan.isEmpty()) {
            return new CoreTransportResponse(CoreOutcome.NOT_FOUND, null, "Fineract loan was not found", Map.of());
        }
        return loanView(loan.get());
    }

    private CoreTransportResponse disburse(CoreTransportRequest request) {
        JsonNode approved = approveIfPending(
                locateLoan(request).orElseThrow(() -> new BusinessRejection("Fineract loan was not found")),
                amount(request));
        long loanId = approved.path("id").asLong();
        String reference = required(request, "transactionReference");
        Optional<JsonNode> existing = transactionByExternalId(loanId, reference);
        if (existing.isPresent()) {
            return posting(loanId, existing.get(), false);
        }
        if (active(approved.path("status"))) {
            Optional<JsonNode> disbursement = disbursement(loanId);
            if (disbursement.isPresent()) {
                return posting(loanId, disbursement.get(), false);
            }
        }
        Map<String, Object> body = dated();
        body.put("actualDisbursementDate", today());
        body.put("transactionAmount", amount(request));
        body.put("paymentTypeId", properties.getFineract().getPaymentTypeId());
        body.put("externalId", reference);
        body.put("note", reference);
        send("POST", "/loans/" + loanId, Map.of("command", "disburse"), body);
        JsonNode transaction = transactionByExternalId(loanId, reference)
                .or(() -> disbursement(loanId))
                .orElseThrow(() -> new BusinessRejection("Fineract did not return the disbursement"));
        return posting(loanId, transaction, false);
    }

    private CoreTransportResponse repay(CoreTransportRequest request) {
        long loanId = locateLoan(request).orElseThrow(() -> new BusinessRejection("Fineract loan was not found")).path("id").asLong();
        String reference = required(request, "transactionReference");
        Optional<JsonNode> existing = transactionByExternalId(loanId, reference);
        if (existing.isPresent() && !existing.get().path("manuallyReversed").asBoolean(false)) {
            return posting(loanId, existing.get(), false);
        }
        Map<String, Object> body = dated();
        body.put("transactionDate", today());
        body.put("transactionAmount", amount(request));
        body.put("paymentTypeId", properties.getFineract().getPaymentTypeId());
        body.put("externalId", reference);
        body.put("note", reference);
        JsonNode created = send("POST", "/loans/" + loanId + "/transactions", Map.of("command", "repayment"), body);
        long transactionId = created.path("resourceId").asLong(0);
        JsonNode transaction = transactionId > 0
                ? send("GET", "/loans/" + loanId + "/transactions/" + transactionId, Map.of(), null)
                : transactionByExternalId(loanId, reference).orElseThrow(() -> new BusinessRejection("Fineract did not return the repayment"));
        return posting(loanId, transaction, false);
    }

    private CoreTransportResponse reverse(CoreTransportRequest request) {
        LoanTxn original = parseRef(text(request, "originalProviderReference"));
        long loanId;
        long transactionId;
        if (original != null) {
            loanId = original.loanId();
            transactionId = original.transactionId();
        } else {
            String originalReference = required(request, "originalReference");
            JsonNode loan = loanByExternalId(originalReference).orElseThrow(() -> new BusinessRejection("Fineract loan was not found"));
            loanId = loan.path("id").asLong();
            transactionId = transactionByExternalId(loanId, originalReference)
                    .or(() -> disbursement(loanId))
                    .map(node -> node.path("id").asLong())
                    .orElseThrow(() -> new BusinessRejection("Fineract transaction was not found"));
        }
        JsonNode transaction = send("GET", "/loans/" + loanId + "/transactions/" + transactionId, Map.of(), null);
        if (!transaction.path("manuallyReversed").asBoolean(false)) {
            Map<String, Object> body = dated();
            body.put("transactionDate", today());
            body.put("transactionAmount", 0);
            body.put("note", text(request, "transactionReference"));
            send("POST", "/loans/" + loanId + "/transactions/" + transactionId, Map.of("command", "undo"), body);
            transaction = send("GET", "/loans/" + loanId + "/transactions/" + transactionId, Map.of(), null);
        }
        if (!transaction.path("manuallyReversed").asBoolean(false)) {
            return rejected("Fineract did not reverse the transaction");
        }
        return posting(loanId, transaction, true);
    }

    private CoreTransportResponse postingStatus(CoreTransportRequest request) {
        LoanTxn reference = parseRef(text(request, "providerReference"));
        if (reference == null) {
            Optional<JsonNode> loan = locateLoan(request);
            if (loan.isEmpty()) {
                return new CoreTransportResponse(CoreOutcome.NOT_FOUND, null, "Fineract transaction was not found", Map.of());
            }
            String externalId = text(request, "transactionReference");
            Optional<JsonNode> transaction = externalId == null
                    ? Optional.empty()
                    : transactionByExternalId(loan.get().path("id").asLong(), externalId);
            if (transaction.isEmpty()) {
                return new CoreTransportResponse(CoreOutcome.NOT_FOUND, null, "Fineract transaction was not found", Map.of());
            }
            return posting(loan.get().path("id").asLong(), transaction.get(), false);
        }
        JsonNode transaction = send(
                "GET",
                "/loans/" + reference.loanId() + "/transactions/" + reference.transactionId(),
                Map.of(),
                null);
        if (reference.undo() && !transaction.path("manuallyReversed").asBoolean(false)) {
            return new CoreTransportResponse(CoreOutcome.NOT_FOUND, null, "Fineract reversal was not posted", Map.of());
        }
        return posting(reference.loanId(), transaction, reference.undo());
    }

    private CoreTransportResponse journals(CoreTransportRequest request) {
        Optional<Long> loanId = resolveLoanId(request);
        if (loanId.isEmpty()) {
            return new CoreTransportResponse(CoreOutcome.NOT_FOUND, null, "Fineract loan was not found", Map.of());
        }
        Map<String, Object> query = new LinkedHashMap<>();
        query.put("loanId", loanId.get());
        query.put("dateFormat", properties.getFineract().getDateFormat());
        query.put("locale", properties.getFineract().getLocale());
        query.put("fromDate", "2000-01-01");
        query.put("toDate", today());
        query.put("limit", 200);
        JsonNode page = send("GET", "/journalentries", query, null);
        List<Map<String, Object>> lines = new ArrayList<>();
        JsonNode items = page.isArray() ? page : page.path("pageItems");
        if (items.isArray()) {
            for (JsonNode item : items) {
                Map<String, Object> line = new LinkedHashMap<>();
                line.put("reference", item.path("transactionId").asText(String.valueOf(item.path("id").asLong())));
                line.put("amount", decimal(item.get("amount")));
                line.put("currencyCode", item.path("currency").path("code").asText(""));
                line.put("direction", item.path("entryType").path("value").asText(""));
                lines.add(line);
            }
        }
        return new CoreTransportResponse(CoreOutcome.SUCCESSFUL, String.valueOf(loanId.get()), "Fineract journal entries", Map.of("lines", lines));
    }

    private CoreTransportResponse customer(JsonNode client) {
        Map<String, Object> attributes = new LinkedHashMap<>();
        attributes.put("customerReference", client.path("externalId").asText(null));
        attributes.put("verified", client.path("active").asBoolean(false) || active(client.path("status")));
        attributes.put("displayName", client.path("displayName").asText(""));
        return new CoreTransportResponse(
                CoreOutcome.SUCCESSFUL,
                String.valueOf(client.path("id").asLong()),
                "Fineract client",
                attributes);
    }

    private CoreTransportResponse loanView(JsonNode loan) {
        Map<String, Object> attributes = new LinkedHashMap<>();
        String id = String.valueOf(loan.path("id").asLong());
        attributes.put("loanAccountReference", id);
        attributes.put("status", loan.path("status").path("value").asText(""));
        return new CoreTransportResponse(CoreOutcome.SUCCESSFUL, id, "Fineract loan", attributes);
    }

    private CoreTransportResponse accountView(JsonNode account) {
        Map<String, Object> attributes = new LinkedHashMap<>();
        attributes.put("accountReference", String.valueOf(account.path("id").asLong()));
        attributes.put("valid", active(account.path("status")));
        attributes.put("status", account.path("status").path("value").asText(""));
        attributes.put("maskedNumber", account.path("accountNo").asText(""));
        return new CoreTransportResponse(CoreOutcome.SUCCESSFUL, attributes.get("accountReference").toString(), "Fineract account", attributes);
    }

    private CoreTransportResponse balance(JsonNode account, String summary, String field) {
        Map<String, Object> attributes = new LinkedHashMap<>();
        attributes.put("accountReference", String.valueOf(account.path("id").asLong()));
        attributes.put("amount", decimal(account.path(summary).get(field)));
        String currency = account.path(summary).path("currency").path("code").asText("");
        if (currency.isBlank()) {
            currency = account.path("currency").path("code").asText("");
        }
        attributes.put("currencyCode", currency);
        attributes.put("status", account.path("status").path("value").asText(""));
        return new CoreTransportResponse(CoreOutcome.SUCCESSFUL, attributes.get("accountReference").toString(), "Fineract balance", attributes);
    }

    private CoreTransportResponse posting(long loanId, JsonNode transaction, boolean undoEnquiry) {
        boolean reversed = transaction.path("manuallyReversed").asBoolean(false);
        boolean posted = undoEnquiry ? reversed : !reversed;
        Map<String, Object> attributes = new LinkedHashMap<>();
        attributes.put("posted", posted);
        attributes.put("reversed", undoEnquiry ? Boolean.FALSE : reversed);
        attributes.put("amount", decimal(transaction.get("amount")));
        attributes.put("currencyCode", transaction.path("currency").path("code").asText(""));
        String providerReference = loanId + ":" + transaction.path("id").asLong() + (undoEnquiry ? ":undo" : "");
        return new CoreTransportResponse(CoreOutcome.SUCCESSFUL, providerReference, "Fineract transaction", attributes);
    }

    private Optional<JsonNode> locateLoan(CoreTransportRequest request) {
        Long id = longOrNull(text(request, "loanAccountReference"));
        if (id == null) {
            id = longOrNull(firstSegment(text(request, "providerReference")));
        }
        if (id != null) {
            Optional<JsonNode> byId = getOptional("/loans/" + id);
            if (byId.isPresent()) {
                return byId;
            }
        }
        String reference = text(request, "transactionReference");
        if (reference == null) {
            return Optional.empty();
        }
        return loanByExternalId(reference);
    }

    private Optional<Long> resolveLoanId(CoreTransportRequest request) {
        return locateLoan(request).map(node -> node.path("id").asLong());
    }

    private Optional<JsonNode> clientByExternalId(String reference) {
        return getOptional("/clients/external-id/" + segment(reference));
    }

    private Optional<JsonNode> loanByExternalId(String reference) {
        return getOptional("/loans/external-id/" + segment(reference));
    }

    private Optional<JsonNode> transactionByExternalId(long loanId, String externalId) {
        return transactions(loanId).stream()
                .filter(node -> externalId.equals(node.path("externalId").asText()))
                .findFirst();
    }

    private Optional<JsonNode> disbursement(long loanId) {
        return transactions(loanId).stream()
                .filter(node -> node.path("type").path("code").asText("").contains("disbursement"))
                .filter(node -> !node.path("manuallyReversed").asBoolean(false))
                .findFirst();
    }

    private List<JsonNode> transactions(long loanId) {
        JsonNode body = send("GET", "/loans/" + loanId + "/transactions", Map.of(), null);
        JsonNode items = body.isArray() ? body : body.path("pageItems");
        if (!items.isArray() || items.isEmpty()) {
            JsonNode loan = send("GET", "/loans/" + loanId, Map.of("associations", "transactions"), null);
            items = loan.path("transactions");
        }
        List<JsonNode> transactions = new ArrayList<>();
        if (items.isArray()) {
            items.forEach(transactions::add);
        }
        return transactions;
    }

    private JsonNode loanProduct() {
        JsonNode cached = loanProduct;
        if (cached == null) {
            cached = send("GET", "/loanproducts/" + properties.getFineract().getLoanProductId(), Map.of(), null);
            loanProduct = cached;
        }
        return cached;
    }

    private JsonNode send(String method, String path, Map<String, ?> query, Map<String, Object> body) {
        try {
            RestClient.RequestBodySpec spec = client.method(HttpMethod.valueOf(method))
                    .uri(builder -> {
                        builder.path(path);
                        query.forEach((key, value) -> {
                            if (value != null) {
                                builder.queryParam(key, value);
                            }
                        });
                        return builder.build();
                    })
                    .headers(this::authenticate);
            if (body != null) {
                spec.contentType(MediaType.APPLICATION_JSON).body(body);
            }
            String response = spec.retrieve().body(String.class);
            if (response == null || response.isBlank()) {
                return objectMapper.createObjectNode();
            }
            return objectMapper.readTree(response);
        } catch (RestClientResponseException ex) {
            throw new HttpFailure(ex.getStatusCode().value(), read(ex.getResponseBodyAsString()));
        } catch (ResourceAccessException ex) {
            throw transport(ex);
        } catch (HttpFailure ex) {
            throw ex;
        } catch (Exception ex) {
            throw new CoreTransportException(CoreTransportException.Failure.UNPARSEABLE, "Fineract response could not be read");
        }
    }

    private Optional<JsonNode> getOptional(String path) {
        try {
            return Optional.of(send("GET", path, Map.of(), null));
        } catch (HttpFailure ex) {
            if (ex.status == 404) {
                return Optional.empty();
            }
            throw ex;
        }
    }

    private void authenticate(HttpHeaders headers) {
        headers.set(TENANT_HEADER, properties.getTenant());
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        String correlation = CorrelationIds.current();
        if (correlation != null && !correlation.isBlank()) {
            headers.set(CorrelationIds.HEADER, correlation);
        }
        String token = properties.getClientId() + ":" + properties.getClientSecret();
        headers.set(HttpHeaders.AUTHORIZATION, "Basic " + Base64.getEncoder().encodeToString(token.getBytes(StandardCharsets.UTF_8)));
    }

    private Map<String, Object> dated() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("dateFormat", properties.getFineract().getDateFormat());
        body.put("locale", properties.getFineract().getLocale());
        return body;
    }

    private String today() {
        return LocalDate.now(zone).format(dates);
    }

    private static void addAccounts(List<Map<String, Object>> rows, JsonNode accounts) {
        if (!accounts.isArray()) {
            return;
        }
        for (JsonNode account : accounts) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("accountReference", String.valueOf(account.path("id").asLong()));
            row.put("valid", active(account.path("status")));
            row.put("status", account.path("status").path("value").asText(""));
            row.put("maskedNumber", account.path("accountNo").asText(""));
            rows.add(row);
        }
    }

    private static boolean active(JsonNode status) {
        if (status.path("active").asBoolean(false)) {
            return true;
        }
        return "active".equalsIgnoreCase(status.path("value").asText(""));
    }

    private static boolean pendingApproval(JsonNode loan) {
        String code = loan.path("status").path("code").asText("");
        return code.contains("pending.approval") || "Submitted and pending approval".equalsIgnoreCase(loan.path("status").path("value").asText(""));
    }

    private static int positive(JsonNode node, String field, int fallback) {
        int value = node.path(field).asInt(fallback);
        return value > 0 ? value : fallback;
    }

    private static int codeId(JsonNode node, String field, int fallback) {
        JsonNode value = node.path(field);
        if (value.isObject()) {
            return value.path("id").asInt(fallback);
        }
        return value.isNumber() ? value.asInt() : fallback;
    }

    private static BigDecimal amount(CoreTransportRequest request) {
        Object value = request.attributes().get("amount");
        if (value == null) {
            throw new BusinessRejection("amount is required");
        }
        try {
            return new BigDecimal(value.toString());
        } catch (NumberFormatException ex) {
            throw new BusinessRejection("amount is not a number");
        }
    }

    private static BigDecimal decimal(JsonNode node) {
        if (node == null || node.isNull() || node instanceof MissingNode || node.isMissingNode()) {
            return BigDecimal.ZERO;
        }
        return new BigDecimal(node.asText());
    }

    private static String required(CoreTransportRequest request, String key) {
        String value = text(request, key);
        if (value == null || value.isBlank()) {
            throw new BusinessRejection(key + " is required");
        }
        return value;
    }

    private static String text(CoreTransportRequest request, String key) {
        Object value = request.attributes().get(key);
        return value == null ? null : value.toString();
    }

    private static Long longOrNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Long.valueOf(value);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static String firstSegment(String value) {
        if (value == null) {
            return null;
        }
        int colon = value.indexOf(':');
        return colon < 0 ? value : value.substring(0, colon);
    }

    private static LoanTxn parseRef(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String[] parts = value.split(":");
        if (parts.length < 2 || parts.length > 3) {
            return null;
        }
        try {
            boolean undo = parts.length == 3 && "undo".equals(parts[2]);
            if (parts.length == 3 && !undo) {
                return null;
            }
            return new LoanTxn(Long.parseLong(parts[0]), Long.parseLong(parts[1]), undo);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static String segment(String value) {
        if (!value.matches("[A-Za-z0-9._:-]{1,100}")) {
            throw new BusinessRejection("The reference contains characters Fineract external ids cannot use");
        }
        return value;
    }

    private static CoreTransportResponse rejected(String message) {
        return new CoreTransportResponse(CoreOutcome.REJECTED, null, message, Map.of());
    }

    private JsonNode read(String body) {
        if (body == null || body.isBlank()) {
            return objectMapper.createObjectNode();
        }
        try {
            return objectMapper.readTree(body);
        } catch (Exception ex) {
            return objectMapper.createObjectNode();
        }
    }

    private static boolean duplicate(HttpFailure failure) {
        if (failure.status != 403 && failure.status != 409) {
            return false;
        }
        JsonNode errors = failure.body.path("errors");
        if (errors.isArray()) {
            for (JsonNode error : errors) {
                String parameter = error.path("parameterName").asText("") + error.path("userMessageGlobalisationCode").asText("");
                if (parameter.toLowerCase(Locale.ROOT).contains("externalid")) {
                    return true;
                }
            }
        }
        String message = message(failure).toLowerCase(Locale.ROOT);
        return message.contains("external") && (message.contains("exist") || message.contains("duplicate"));
    }

    private static CoreTransportException mapHttp(HttpFailure failure) {
        if (failure.status == 401 || failure.status == 403 && failure.body.path("errors").isMissingNode()) {
            return new CoreTransportException(CoreTransportException.Failure.AUTHENTICATION, "Fineract authentication failed");
        }
        if (failure.status == 404) {
            return new CoreTransportException(CoreTransportException.Failure.REJECTED, "Fineract resource was not found");
        }
        if (failure.status >= 400 && failure.status < 500) {
            return new CoreTransportException(CoreTransportException.Failure.REJECTED, message(failure));
        }
        return new CoreTransportException(CoreTransportException.Failure.UNAVAILABLE, "Fineract returned " + failure.status);
    }

    private static String message(HttpFailure failure) {
        JsonNode errors = failure.body.path("errors");
        if (errors.isArray() && !errors.isEmpty()) {
            String user = errors.get(0).path("defaultUserMessage").asText("");
            if (!user.isBlank()) {
                return user;
            }
        }
        String user = failure.body.path("defaultUserMessage").asText("");
        return user.isBlank() ? "Fineract rejected the instruction" : user;
    }

    private static CoreTransportException transport(ResourceAccessException exception) {
        if (causedBy(exception, HttpTimeoutException.class) || causedBy(exception, java.net.SocketTimeoutException.class)) {
            return new CoreTransportException(CoreTransportException.Failure.TIMEOUT, "Fineract request timed out");
        }
        if (causedBy(exception, ConnectException.class)) {
            return new CoreTransportException(CoreTransportException.Failure.UNAVAILABLE, "Fineract connection failed");
        }
        return new CoreTransportException(CoreTransportException.Failure.UNAVAILABLE, "Fineract request failed");
    }

    private static boolean causedBy(Throwable throwable, Class<? extends Throwable> type) {
        Throwable current = throwable;
        while (current != null) {
            if (type.isInstance(current)) {
                return true;
            }
            current = current.getCause();
        }
        return false;
    }

    private record LoanTxn(long loanId, long transactionId, boolean undo) {
    }

    private static final class HttpFailure extends RuntimeException {
        private final int status;
        private final JsonNode body;

        private HttpFailure(int status, JsonNode body) {
            this.status = status;
            this.body = body;
        }
    }

    private static final class BusinessRejection extends RuntimeException {
        private BusinessRejection(String message) {
            super(message);
        }
    }
}
