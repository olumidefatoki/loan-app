package com.mfb.lending.module.integration.corebanking;

import java.io.IOException;
import java.io.InputStream;
import java.net.http.HttpClient;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.cert.CertificateException;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.time.Duration;
import java.util.Collection;

import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509ExtendedTrustManager;

/**
 * Trusts one pinned Fineract server certificate.
 * The bundled local certificate expired in 2024 and has no subject alternative name, so the
 * platform trust manager rejects it. Pinning compares the leaf certificate bytes and does not
 * disable certificate checks for any other server.
 */
final class FineractServerTrust {

    private FineractServerTrust() {
    }

    static HttpClient httpClient(String trustLocation, Duration connectTimeout) {
        HttpClient.Builder builder = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(connectTimeout);
        if (trustLocation != null && !trustLocation.isBlank()) {
            X509Certificate pinned = load(trustLocation.trim());
            SSLContext context = context(pinned);
            SSLParameters parameters = new SSLParameters();
            parameters.setEndpointIdentificationAlgorithm(null);
            builder.sslContext(context).sslParameters(parameters);
        }
        return builder.build();
    }

    private static SSLContext context(X509Certificate pinned) {
        try {
            SSLContext context = SSLContext.getInstance("TLS");
            context.init(null, new TrustManager[] {new PinnedTrustManager(pinned)}, null);
            return context;
        } catch (Exception ex) {
            throw new IllegalStateException("Core banking trust certificate could not be used", ex);
        }
    }

    private static X509Certificate load(String location) {
        if (location.contains("://") && !location.startsWith("classpath:")) {
            throw new IllegalStateException("Core banking trust certificate must be a file or classpath resource");
        }
        try (InputStream input = open(location)) {
            CertificateFactory factory = CertificateFactory.getInstance("X.509");
            Collection<? extends java.security.cert.Certificate> certificates = factory.generateCertificates(input);
            for (java.security.cert.Certificate certificate : certificates) {
                if (certificate instanceof X509Certificate x509) {
                    return x509;
                }
            }
            throw new IllegalStateException("Core banking trust certificate file did not contain a certificate");
        } catch (IOException | CertificateException ex) {
            throw new IllegalStateException("Core banking trust certificate could not be read", ex);
        }
    }

    private static InputStream open(String location) throws IOException {
        if (location.startsWith("classpath:")) {
            String path = location.substring("classpath:".length());
            if (path.startsWith("/")) {
                path = path.substring(1);
            }
            InputStream input = FineractServerTrust.class.getClassLoader().getResourceAsStream(path);
            if (input == null) {
                throw new IOException("classpath resource was not found");
            }
            return input;
        }
        Path path = Path.of(location);
        if (!Files.isRegularFile(path)) {
            throw new IOException("file was not found");
        }
        return Files.newInputStream(path);
    }

    private static final class PinnedTrustManager extends X509ExtendedTrustManager {

        private final X509Certificate pinned;

        private PinnedTrustManager(X509Certificate pinned) {
            this.pinned = pinned;
        }

        @Override
        public void checkClientTrusted(X509Certificate[] chain, String authType) throws CertificateException {
            throw new CertificateException("Core banking does not use client certificates");
        }

        @Override
        public void checkServerTrusted(X509Certificate[] chain, String authType) throws CertificateException {
            if (chain == null || chain.length == 0 || !same(chain[0], pinned)) {
                throw new CertificateException("Fineract certificate did not match the pinned certificate");
            }
        }

        @Override
        public void checkClientTrusted(X509Certificate[] chain, String authType, java.net.Socket socket) throws CertificateException {
            checkClientTrusted(chain, authType);
        }

        @Override
        public void checkServerTrusted(X509Certificate[] chain, String authType, java.net.Socket socket) throws CertificateException {
            checkServerTrusted(chain, authType);
        }

        @Override
        public void checkClientTrusted(X509Certificate[] chain, String authType, javax.net.ssl.SSLEngine engine) throws CertificateException {
            checkClientTrusted(chain, authType);
        }

        @Override
        public void checkServerTrusted(X509Certificate[] chain, String authType, javax.net.ssl.SSLEngine engine) throws CertificateException {
            checkServerTrusted(chain, authType);
        }

        @Override
        public X509Certificate[] getAcceptedIssuers() {
            return new X509Certificate[] {pinned};
        }

        private static boolean same(X509Certificate presented, X509Certificate expected) throws CertificateException {
            return MessageDigest.isEqual(presented.getEncoded(), expected.getEncoded());
        }
    }
}
