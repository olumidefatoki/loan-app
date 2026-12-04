package com.mfb.lending.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.web.header.HeaderWriter;
import org.springframework.security.web.header.writers.ContentSecurityPolicyHeaderWriter;

/**
 * Keeps API responses on a locked-down policy and lets the Swagger UI document
 * load its own same-origin scripts, styles, and OpenAPI document.
 */
final class ApiContentSecurityPolicyWriter implements HeaderWriter {

    static final String API_POLICY = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";

    static final String SWAGGER_UI_POLICY = String.join("; ",
            "default-src 'none'",
            "script-src 'self'",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data:",
            "font-src 'self' data:",
            "connect-src 'self'",
            "frame-ancestors 'none'",
            "base-uri 'self'");

    private final HeaderWriter apiPolicy = new ContentSecurityPolicyHeaderWriter(API_POLICY);
    private final HeaderWriter swaggerUiPolicy = new ContentSecurityPolicyHeaderWriter(SWAGGER_UI_POLICY);

    @Override
    public void writeHeaders(HttpServletRequest request, HttpServletResponse response) {
        if (isSwaggerUiDocument(request)) {
            swaggerUiPolicy.writeHeaders(request, response);
        } else {
            apiPolicy.writeHeaders(request, response);
        }
    }

    static boolean isSwaggerUiDocument(HttpServletRequest request) {
        String path = request.getServletPath();
        if (path == null || path.isEmpty()) {
            path = request.getRequestURI();
            String contextPath = request.getContextPath();
            if (contextPath != null && !contextPath.isEmpty() && path != null && path.startsWith(contextPath)) {
                path = path.substring(contextPath.length());
            }
        }
        return "/swagger-ui.html".equals(path) || "/swagger-ui/index.html".equals(path);
    }
}
