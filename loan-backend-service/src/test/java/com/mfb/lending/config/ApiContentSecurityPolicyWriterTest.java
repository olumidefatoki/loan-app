package com.mfb.lending.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.assertj.core.api.Assertions.assertThat;

class ApiContentSecurityPolicyWriterTest {

    private final ApiContentSecurityPolicyWriter writer = new ApiContentSecurityPolicyWriter();

    @Test
    void apiResponsesKeepTheStrictPolicy() {
        MockHttpServletResponse response = write("GET", "/api/v1/system/version");

        assertThat(response.getHeader("Content-Security-Policy"))
                .isEqualTo(ApiContentSecurityPolicyWriter.API_POLICY);
    }

    @Test
    void swaggerAssetsStayOnTheStrictPolicy() {
        MockHttpServletResponse response = write("GET", "/swagger-ui/swagger-ui-bundle.js");

        assertThat(response.getHeader("Content-Security-Policy"))
                .isEqualTo(ApiContentSecurityPolicyWriter.API_POLICY);
    }

    @Test
    void swaggerUiDocumentCanLoadItsOwnAssets() {
        MockHttpServletResponse index = write("GET", "/swagger-ui/index.html");
        MockHttpServletResponse redirect = write("GET", "/swagger-ui.html");

        assertThat(index.getHeader("Content-Security-Policy"))
                .isEqualTo(ApiContentSecurityPolicyWriter.SWAGGER_UI_POLICY);
        assertThat(redirect.getHeader("Content-Security-Policy"))
                .isEqualTo(ApiContentSecurityPolicyWriter.SWAGGER_UI_POLICY);
        assertThat(index.getHeader("Content-Security-Policy")).contains("script-src 'self'", "connect-src 'self'");
    }

    private MockHttpServletResponse write(String method, String path) {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        MockHttpServletResponse response = new MockHttpServletResponse();
        writer.writeHeaders(request, response);
        return response;
    }
}
