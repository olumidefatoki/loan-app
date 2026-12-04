package com.mfb.lending.module.integration.corebanking;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.tomakehurst.wiremock.WireMockServer;
import com.mfb.lending.config.CoreBankingProperties;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import static com.github.tomakehurst.wiremock.client.WireMock.aResponse;
import static com.github.tomakehurst.wiremock.client.WireMock.equalTo;
import static com.github.tomakehurst.wiremock.client.WireMock.get;
import static com.github.tomakehurst.wiremock.client.WireMock.getRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.post;
import static com.github.tomakehurst.wiremock.client.WireMock.postRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.urlPathEqualTo;
import static com.github.tomakehurst.wiremock.stubbing.Scenario.STARTED;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FineractCoreBankingClientTest {

    private final WireMockServer server = new WireMockServer(com.github.tomakehurst.wiremock.core.WireMockConfiguration.wireMockConfig().dynamicPort());

    @AfterEach
    void stop() {
        if (server.isRunning()) {
            server.stop();
        }
    }

    @Test
    void findsAClientAndRejectsAuthenticationFailure() {
        server.start();
        server.stubFor(get(urlPathEqualTo("/clients/external-id/cust-1"))
                .willReturn(json(200, """
                        {"id":9,"externalId":"cust-1","displayName":"Customer cust-1","active":true,"status":{"value":"Active"}}
                        """)));
        FineractCoreBankingClient client = client();

        CoreBankingClient.CoreTransportResponse found = client.exchange(request(
                CoreOperation.FIND_CUSTOMER,
                Map.of("customerReference", "cust-1")));

        assertThat(found.outcome()).isEqualTo(CoreOutcome.SUCCESSFUL);
        assertThat(found.attributes()).containsEntry("customerReference", "cust-1").containsEntry("verified", true);
        server.verify(getRequestedFor(urlPathEqualTo("/clients/external-id/cust-1"))
                .withHeader("Fineract-Platform-TenantId", equalTo("default"))
                .withHeader("Authorization", equalTo("Basic bWlmb3M6cGFzc3dvcmQ=")));

        server.stubFor(get(urlPathEqualTo("/clients/external-id/missing"))
                .willReturn(aResponse().withStatus(401).withBody("{\"error\":\"Unauthorized\"}")));
        assertThatThrownBy(() -> client.exchange(request(CoreOperation.VERIFY_CUSTOMER, Map.of("customerReference", "missing"))))
                .isInstanceOf(CoreTransportException.class)
                .extracting("failure")
                .isEqualTo(CoreTransportException.Failure.AUTHENTICATION);
    }

    @Test
    void createsAndApprovesALoanThenDisbursesAndReverses() {
        server.start();
        server.stubFor(get(urlPathEqualTo("/clients/external-id/cust-1"))
                .willReturn(json(200, """
                        {"id":9,"externalId":"cust-1","active":true,"displayName":"Customer cust-1"}
                        """)));
        server.stubFor(get(urlPathEqualTo("/loanproducts/1"))
                .willReturn(json(200, """
                        {"id":1,"currency":{"code":"NGN"},"numberOfRepayments":12,"repaymentEvery":1,
                        "repaymentFrequencyType":{"id":2},"interestRatePerPeriod":1.0,"amortizationType":{"id":1},
                        "interestType":{"id":0},"interestCalculationPeriodType":{"id":1},
                        "transactionProcessingStrategyCode":"mifos-standard-strategy"}
                        """)));
        server.stubFor(get(urlPathEqualTo("/loans/external-id/loan-ref"))
                .inScenario("loan")
                .whenScenarioStateIs(STARTED)
                .willReturn(aResponse().withStatus(404))
                .willSetStateTo("submitted"));
        server.stubFor(post(urlPathEqualTo("/loans"))
                .willReturn(json(200, "{\"resourceId\":15,\"loanId\":15}")));
        server.stubFor(get(urlPathEqualTo("/loans/external-id/loan-ref"))
                .inScenario("loan")
                .whenScenarioStateIs("submitted")
                .willReturn(json(200, pendingLoan()))
                .willSetStateTo("approving"));
        server.stubFor(post(urlPathEqualTo("/loans/15"))
                .withQueryParam("command", equalTo("approve"))
                .willReturn(json(200, "{\"resourceId\":15}")));
        server.stubFor(get(urlPathEqualTo("/loans/external-id/loan-ref"))
                .inScenario("loan")
                .whenScenarioStateIs("approving")
                .willReturn(json(200, approvedLoan())));
        server.stubFor(get(urlPathEqualTo("/loans/15"))
                .willReturn(json(200, approvedLoan())));
        server.stubFor(get(urlPathEqualTo("/loans/15/transactions"))
                .inScenario("disburse")
                .whenScenarioStateIs(STARTED)
                .willReturn(json(200, "[]")));
        server.stubFor(post(urlPathEqualTo("/loans/15"))
                .withQueryParam("command", equalTo("disburse"))
                .inScenario("disburse")
                .willReturn(json(200, "{\"resourceId\":15}"))
                .willSetStateTo("posted"));
        server.stubFor(get(urlPathEqualTo("/loans/15/transactions"))
                .inScenario("disburse")
                .whenScenarioStateIs("posted")
                .willReturn(json(200, """
                        [{"id":8,"externalId":"loan-ref","amount":1000.00,"manuallyReversed":false,
                        "type":{"code":"loanTransactionType.disbursement"},"currency":{"code":"NGN"}}]
                        """)));
        server.stubFor(get(urlPathEqualTo("/loans/15/transactions/8"))
                .inScenario("undo")
                .whenScenarioStateIs(STARTED)
                .willReturn(json(200, disbursement(false))));
        server.stubFor(post(urlPathEqualTo("/loans/15/transactions/8"))
                .withQueryParam("command", equalTo("undo"))
                .inScenario("undo")
                .willReturn(json(200, "{\"resourceId\":8}"))
                .willSetStateTo("reversed"));
        server.stubFor(get(urlPathEqualTo("/loans/15/transactions/8"))
                .inScenario("undo")
                .whenScenarioStateIs("reversed")
                .willReturn(json(200, disbursement(true))));
        FineractCoreBankingClient client = client();

        CoreBankingClient.CoreTransportResponse created = client.exchange(request(CoreOperation.CREATE_LOAN_ACCOUNT, Map.of(
                "customerReference", "cust-1",
                "transactionReference", "loan-ref",
                "amount", "1000.00",
                "currencyCode", "NGN")));
        assertThat(created.outcome()).isEqualTo(CoreOutcome.SUCCESSFUL);
        assertThat(created.attributes()).containsEntry("loanAccountReference", "15");
        server.verify(postRequestedFor(urlPathEqualTo("/loans/15")).withQueryParam("command", equalTo("approve")));

        CoreBankingClient.CoreTransportResponse disbursed = client.exchange(request(CoreOperation.SUBMIT_DISBURSEMENT, Map.of(
                "loanAccountReference", "15",
                "transactionReference", "loan-ref",
                "amount", "1000.00",
                "currencyCode", "NGN")));
        assertThat(disbursed.providerReference()).isEqualTo("15:8");
        assertThat(disbursed.attributes()).containsEntry("posted", true);

        CoreBankingClient.CoreTransportResponse reversed = client.exchange(request(CoreOperation.REVERSAL, Map.of(
                "originalProviderReference", "15:8",
                "originalReference", "loan-ref",
                "transactionReference", "loan-ref-undo",
                "amount", "1000.00",
                "currencyCode", "NGN")));
        assertThat(reversed.providerReference()).isEqualTo("15:8:undo");
        assertThat(reversed.attributes()).containsEntry("posted", true).containsEntry("reversed", false);

        CoreBankingClient.CoreTransportResponse status = client.exchange(request(CoreOperation.REPAYMENT_STATUS, Map.of(
                "providerReference", "15:8:undo",
                "transactionReference", "loan-ref-undo")));
        assertThat(status.attributes()).containsEntry("posted", true);
    }

    @Test
    void rejectsALoanProductInAnotherCurrency() {
        server.start();
        server.stubFor(get(urlPathEqualTo("/clients/external-id/cust-1"))
                .willReturn(json(200, "{\"id\":9,\"externalId\":\"cust-1\",\"active\":true}")));
        server.stubFor(get(urlPathEqualTo("/loans/external-id/loan-ref")).willReturn(aResponse().withStatus(404)));
        server.stubFor(get(urlPathEqualTo("/loanproducts/1"))
                .willReturn(json(200, "{\"id\":1,\"currency\":{\"code\":\"USD\"},\"numberOfRepayments\":1,\"repaymentEvery\":1}")));
        FineractCoreBankingClient client = client();

        CoreBankingClient.CoreTransportResponse response = client.exchange(request(CoreOperation.CREATE_LOAN_ACCOUNT, Map.of(
                "customerReference", "cust-1",
                "transactionReference", "loan-ref",
                "amount", "1000.00",
                "currencyCode", "NGN")));

        assertThat(response.outcome()).isEqualTo(CoreOutcome.REJECTED);
        assertThat(response.message()).contains("USD");
        server.verify(0, postRequestedFor(urlPathEqualTo("/loans")));
    }

    @Test
    void pinnedLocalCertificateLoads() {
        HttpClient httpClient = FineractServerTrust.httpClient("classpath:fineract/localhost.crt", Duration.ofSeconds(2));
        assertThat(httpClient).isNotNull();
    }

    private FineractCoreBankingClient client() {
        CoreBankingProperties properties = new CoreBankingProperties();
        properties.setProvider("fineract");
        properties.setBaseUrl(server.baseUrl());
        properties.setAuthenticationMethod("BASIC");
        properties.setClientId("mifos");
        properties.setClientSecret("password");
        properties.setTenant("default");
        properties.setRequestTimeout(Duration.ofSeconds(2));
        properties.setConnectTimeout(Duration.ofSeconds(2));
        properties.validate();
        return new FineractCoreBankingClient(properties, new ObjectMapper());
    }

    private static CoreBankingClient.CoreTransportRequest request(CoreOperation operation, Map<String, Object> attributes) {
        return new CoreBankingClient.CoreTransportRequest(operation, "idem-key-1", "loan-ref", "corr-1", attributes);
    }

    private static com.github.tomakehurst.wiremock.client.ResponseDefinitionBuilder json(int status, String body) {
        return aResponse().withStatus(status).withHeader("Content-Type", "application/json").withBody(body);
    }

    private static String pendingLoan() {
        return """
                {"id":15,"externalId":"loan-ref","status":{"code":"loanStatusType.submitted.and.pending.approval","value":"Submitted and pending approval"}}
                """;
    }

    private static String approvedLoan() {
        return """
                {"id":15,"externalId":"loan-ref","status":{"code":"loanStatusType.approved","value":"Approved"}}
                """;
    }

    private static String disbursement(boolean reversed) {
        return """
                {"id":8,"externalId":"loan-ref","amount":1000.00,"manuallyReversed":%s,"type":{"code":"loanTransactionType.disbursement"},"currency":{"code":"NGN"}}
                """.formatted(reversed);
    }
}
