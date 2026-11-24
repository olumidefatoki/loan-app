package com.mfb.lending.config;

import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.responses.ApiResponses;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class OpenApiContractTest {

    @Test
    void createAndAcceptStatusesFollowTheController() {
        ApiResponses created = responses();
        OpenApiConfig.documentSuccess(created, "CustomerAuthController.register");
        assertThat(created.containsKey("201")).isTrue();
        assertThat(created.containsKey("200")).isFalse();
        assertThat(created.get("201").getDescription()).isEqualTo("Created");

        ApiResponses accepted = responses();
        OpenApiConfig.documentSuccess(accepted, "CoreBankingAdminController.disburse");
        assertThat(accepted.containsKey("202")).isTrue();
        assertThat(accepted.containsKey("200")).isFalse();

        ApiResponses pending = responses();
        OpenApiConfig.documentSuccess(pending, "ReportExportController.create");
        assertThat(pending.containsKey("200")).isTrue();
        assertThat(pending.containsKey("202")).isTrue();

        ApiResponses unchanged = responses();
        OpenApiConfig.documentSuccess(unchanged, "CustomerAuthController.login");
        assertThat(unchanged.containsKey("200")).isTrue();
        assertThat(unchanged.containsKey("201")).isFalse();
    }

    @Test
    void tokenReuseAndRevocationStayOnUnauthorized() {
        Operation operation = new OpenApiConfig().errorEnvelopeCustomizer().customize(new Operation(), null);
        assertThat(operation.getResponses().get("401").getDescription()).contains("TOKEN_REUSE", "TOKEN_REVOKED");
        assertThat(operation.getResponses().get("409").getDescription()).doesNotContain("TOKEN_REUSE", "TOKEN_REVOKED");
    }

    private static ApiResponses responses() {
        ApiResponses responses = new ApiResponses();
        responses.addApiResponse("200", new ApiResponse().description("OK"));
        return responses;
    }
}
