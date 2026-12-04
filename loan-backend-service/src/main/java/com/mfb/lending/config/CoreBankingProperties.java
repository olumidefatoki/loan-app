package com.mfb.lending.config;

import java.time.DateTimeException;
import java.time.Duration;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import com.mfb.lending.common.security.OutboundEndpoint;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.core-banking")
public class CoreBankingProperties {

    private String provider = "mock";
    private String baseUrl = "";
    private String authenticationMethod = "";
    private String clientId = "";
    private String clientSecret = "";
    private String apiKey = "";
    private String apiKeyHeader = "X-Api-Key";
    private boolean allowInsecureTls;
    private Duration requestTimeout = Duration.ofSeconds(5);
    private Duration connectTimeout = Duration.ofSeconds(2);
    private long outboxPollMs = 15_000;
    private final Retry retry = new Retry();
    private final CircuitBreaker circuitBreaker = new CircuitBreaker();
    private final Webhook webhook = new Webhook();
    private String tenant = "default";
    private String trustCertificate = "";
    private final Fineract fineract = new Fineract();
    private Map<String, String> paths = new LinkedHashMap<>();

    public void validate() {
        String selected = provider == null ? "" : provider.trim().toLowerCase(Locale.ROOT);
        if (!selected.equals("mock") && !selected.equals("http") && !selected.equals("fineract")) {
            throw new IllegalStateException("app.core-banking.provider must be mock, http, or fineract");
        }
        provider = selected;
        if (allowInsecureTls) {
            throw new IllegalStateException("Insecure TLS is not permitted for core banking");
        }
        if (requestTimeout == null || requestTimeout.isNegative() || requestTimeout.isZero()) {
            throw new IllegalStateException("app.core-banking.request-timeout must be positive");
        }
        if (connectTimeout == null || connectTimeout.isNegative() || connectTimeout.isZero()) {
            throw new IllegalStateException("app.core-banking.connect-timeout must be positive");
        }
        if (outboxPollMs < 1000) {
            throw new IllegalStateException("app.core-banking.outbox-poll-ms must be at least 1000");
        }
        retry.validate();
        circuitBreaker.validate();
        webhook.validate();
        if (http()) {
            validateHttp();
        }
        if (fineract()) {
            validateFineract();
        }
    }

    public boolean http() {
        return "http".equals(provider);
    }

    public boolean fineract() {
        return "fineract".equals(provider);
    }

    public boolean remote() {
        return http() || fineract();
    }

    public String path(String operation) {
        if (paths == null || operation == null) {
            return "";
        }
        String value = paths.get(operation);
        return value == null ? "" : value.trim();
    }

    private void validateHttp() {
        if (baseUrl == null || baseUrl.isBlank()) {
            throw new IllegalStateException("app.core-banking.base-url is required when the HTTP provider is selected");
        }
        try {
            baseUrl = OutboundEndpoint.requireBaseUrl(baseUrl);
        } catch (IllegalStateException ex) {
            throw new IllegalStateException("app.core-banking.base-url is not an allowed HTTPS URL", ex);
        }
        if (paths != null) {
            for (String path : paths.values()) {
                if (path != null && !path.isBlank()) {
                    try {
                        OutboundEndpoint.requireRelativePath(path);
                    } catch (IllegalStateException ex) {
                        throw new IllegalStateException("app.core-banking.paths must be relative paths", ex);
                    }
                }
            }
        }
        String method = authenticationMethod == null ? "" : authenticationMethod.trim().toUpperCase(Locale.ROOT);
        if (!method.equals("NONE") && !method.equals("API_KEY") && !method.equals("BEARER") && !method.equals("BASIC")) {
            throw new IllegalStateException(
                    "app.core-banking.authentication-method must be NONE, API_KEY, BEARER, or BASIC until a provider contract is supplied");
        }
        authenticationMethod = method;
        if (method.equals("API_KEY") && (apiKey == null || apiKey.isBlank() || apiKeyHeader == null || apiKeyHeader.isBlank())) {
            throw new IllegalStateException("API key authentication requires app.core-banking.api-key and api-key-header");
        }
        if (method.equals("BEARER") && (apiKey == null || apiKey.isBlank())) {
            throw new IllegalStateException("Bearer authentication requires app.core-banking.api-key");
        }
        if (method.equals("BASIC") && (clientId == null || clientId.isBlank() || clientSecret == null || clientSecret.isBlank())) {
            throw new IllegalStateException("Basic authentication requires app.core-banking.client-id and client-secret");
        }
    }

    private void validateFineract() {
        if (baseUrl == null || baseUrl.isBlank()) {
            throw new IllegalStateException("app.core-banking.base-url is required when the Fineract provider is selected");
        }
        try {
            baseUrl = OutboundEndpoint.requireBaseUrl(baseUrl);
        } catch (IllegalStateException ex) {
            throw new IllegalStateException("app.core-banking.base-url is not an allowed URL", ex);
        }
        String method = authenticationMethod == null ? "" : authenticationMethod.trim().toUpperCase(Locale.ROOT);
        if (!method.equals("BASIC")) {
            throw new IllegalStateException("Fineract requires app.core-banking.authentication-method=BASIC");
        }
        authenticationMethod = method;
        if (clientId == null || clientId.isBlank() || clientSecret == null || clientSecret.isBlank()) {
            throw new IllegalStateException("Fineract requires app.core-banking.client-id and client-secret");
        }
        if (tenant == null || tenant.isBlank() || tenant.length() > 64 || tenant.contains("/") || tenant.contains("\\")) {
            throw new IllegalStateException("app.core-banking.tenant is required");
        }
        tenant = tenant.trim();
        if (trustCertificate != null && trustCertificate.contains("://") && !trustCertificate.startsWith("classpath:")) {
            throw new IllegalStateException("app.core-banking.trust-certificate must be a file or classpath resource");
        }
        fineract.validate();
    }

    public String getProvider() {
        return provider;
    }

    public void setProvider(String provider) {
        this.provider = provider;
    }

    public String getBaseUrl() {
        return baseUrl;
    }

    public void setBaseUrl(String baseUrl) {
        this.baseUrl = baseUrl;
    }

    public String getAuthenticationMethod() {
        return authenticationMethod;
    }

    public void setAuthenticationMethod(String authenticationMethod) {
        this.authenticationMethod = authenticationMethod;
    }

    public String getClientId() {
        return clientId;
    }

    public void setClientId(String clientId) {
        this.clientId = clientId;
    }

    public String getClientSecret() {
        return clientSecret;
    }

    public void setClientSecret(String clientSecret) {
        this.clientSecret = clientSecret;
    }

    public String getApiKey() {
        return apiKey;
    }

    public void setApiKey(String apiKey) {
        this.apiKey = apiKey;
    }

    public String getApiKeyHeader() {
        return apiKeyHeader;
    }

    public void setApiKeyHeader(String apiKeyHeader) {
        this.apiKeyHeader = apiKeyHeader;
    }

    public boolean isAllowInsecureTls() {
        return allowInsecureTls;
    }

    public void setAllowInsecureTls(boolean allowInsecureTls) {
        this.allowInsecureTls = allowInsecureTls;
    }

    public Duration getRequestTimeout() {
        return requestTimeout;
    }

    public void setRequestTimeout(Duration requestTimeout) {
        this.requestTimeout = requestTimeout;
    }

    public Duration getConnectTimeout() {
        return connectTimeout;
    }

    public void setConnectTimeout(Duration connectTimeout) {
        this.connectTimeout = connectTimeout;
    }

    public long getOutboxPollMs() {
        return outboxPollMs;
    }

    public void setOutboxPollMs(long outboxPollMs) {
        this.outboxPollMs = outboxPollMs;
    }

    public Retry getRetry() {
        return retry;
    }

    public CircuitBreaker getCircuitBreaker() {
        return circuitBreaker;
    }

    public Webhook getWebhook() {
        return webhook;
    }

    public String getTenant() {
        return tenant;
    }

    public void setTenant(String tenant) {
        this.tenant = tenant;
    }

    public String getTrustCertificate() {
        return trustCertificate;
    }

    public void setTrustCertificate(String trustCertificate) {
        this.trustCertificate = trustCertificate == null ? "" : trustCertificate;
    }

    public Fineract getFineract() {
        return fineract;
    }

    public Map<String, String> getPaths() {
        return paths;
    }

    public void setPaths(Map<String, String> paths) {
        this.paths = paths == null ? new LinkedHashMap<>() : paths;
    }

    public static final class Retry {
        private int maxAttempts = 3;
        private Duration initialBackoff = Duration.ofMillis(200);
        private Duration maxBackoff = Duration.ofSeconds(2);
        private int multiplier = 2;

        void validate() {
            if (maxAttempts < 1) {
                throw new IllegalStateException("app.core-banking.retry.max-attempts must be at least 1");
            }
            if (initialBackoff == null || initialBackoff.isNegative()) {
                throw new IllegalStateException("app.core-banking.retry.initial-backoff must be zero or positive");
            }
            if (maxBackoff == null || maxBackoff.compareTo(initialBackoff) < 0) {
                throw new IllegalStateException("app.core-banking.retry.max-backoff must be at least the initial backoff");
            }
            if (multiplier < 1) {
                throw new IllegalStateException("app.core-banking.retry.multiplier must be at least 1");
            }
        }

        public int getMaxAttempts() {
            return maxAttempts;
        }

        public void setMaxAttempts(int maxAttempts) {
            this.maxAttempts = maxAttempts;
        }

        public Duration getInitialBackoff() {
            return initialBackoff;
        }

        public void setInitialBackoff(Duration initialBackoff) {
            this.initialBackoff = initialBackoff;
        }

        public Duration getMaxBackoff() {
            return maxBackoff;
        }

        public void setMaxBackoff(Duration maxBackoff) {
            this.maxBackoff = maxBackoff;
        }

        public int getMultiplier() {
            return multiplier;
        }

        public void setMultiplier(int multiplier) {
            this.multiplier = multiplier;
        }
    }

    public static final class CircuitBreaker {
        private int failureThreshold = 5;
        private Duration openDuration = Duration.ofSeconds(30);

        void validate() {
            if (failureThreshold < 1) {
                throw new IllegalStateException("app.core-banking.circuit-breaker.failure-threshold must be at least 1");
            }
            if (openDuration == null || openDuration.isNegative() || openDuration.isZero()) {
                throw new IllegalStateException("app.core-banking.circuit-breaker.open-duration must be positive");
            }
        }

        public int getFailureThreshold() {
            return failureThreshold;
        }

        public void setFailureThreshold(int failureThreshold) {
            this.failureThreshold = failureThreshold;
        }

        public Duration getOpenDuration() {
            return openDuration;
        }

        public void setOpenDuration(Duration openDuration) {
            this.openDuration = openDuration;
        }
    }

    public static final class Fineract {
        private long officeId = 1;
        private long loanProductId = 1;
        private long paymentTypeId = 1;
        private int legalFormId = 1;
        private String locale = "en";
        private String dateFormat = "yyyy-MM-dd";
        private String zone = "Africa/Lagos";

        void validate() {
            if (officeId < 1 || loanProductId < 1 || paymentTypeId < 1) {
                throw new IllegalStateException("Fineract office, loan product, and payment type ids must be positive");
            }
            if (legalFormId != 1 && legalFormId != 2) {
                throw new IllegalStateException("Fineract legal form must be 1 for a person or 2 for an entity");
            }
            if (locale == null || locale.isBlank()) {
                throw new IllegalStateException("app.core-banking.fineract.locale is required");
            }
            if (dateFormat == null || dateFormat.isBlank()) {
                throw new IllegalStateException("app.core-banking.fineract.date-format is required");
            }
            try {
                DateTimeFormatter.ofPattern(dateFormat, Locale.ENGLISH);
            } catch (IllegalArgumentException ex) {
                throw new IllegalStateException("app.core-banking.fineract.date-format is not a date pattern", ex);
            }
            try {
                ZoneId.of(zone);
            } catch (DateTimeException ex) {
                throw new IllegalStateException("app.core-banking.fineract.zone is not a time zone", ex);
            }
        }

        public long getOfficeId() {
            return officeId;
        }

        public void setOfficeId(long officeId) {
            this.officeId = officeId;
        }

        public long getLoanProductId() {
            return loanProductId;
        }

        public void setLoanProductId(long loanProductId) {
            this.loanProductId = loanProductId;
        }

        public long getPaymentTypeId() {
            return paymentTypeId;
        }

        public void setPaymentTypeId(long paymentTypeId) {
            this.paymentTypeId = paymentTypeId;
        }

        public int getLegalFormId() {
            return legalFormId;
        }

        public void setLegalFormId(int legalFormId) {
            this.legalFormId = legalFormId;
        }

        public String getLocale() {
            return locale;
        }

        public void setLocale(String locale) {
            this.locale = locale;
        }

        public String getDateFormat() {
            return dateFormat;
        }

        public void setDateFormat(String dateFormat) {
            this.dateFormat = dateFormat;
        }

        public String getZone() {
            return zone;
        }

        public void setZone(String zone) {
            this.zone = zone;
        }
    }

    public static final class Webhook {
        private String secret = "";
        private Duration replayWindow = Duration.ofMinutes(5);

        void validate() {
            if (replayWindow == null || replayWindow.compareTo(Duration.ofSeconds(1)) < 0) {
                throw new IllegalStateException("app.core-banking.webhook.replay-window must be at least 1 second");
            }
        }

        public String getSecret() {
            return secret;
        }

        public void setSecret(String secret) {
            this.secret = secret == null ? "" : secret;
        }

        public Duration getReplayWindow() {
            return replayWindow;
        }

        public void setReplayWindow(Duration replayWindow) {
            this.replayWindow = replayWindow;
        }
    }
}
