package com.finsight.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;

import static org.assertj.core.api.Assertions.assertThat;

class SecurityConfigurationTest {

    @Test
    void allowsOnlyTheConfiguredFrontendOrigins() {
        CorsConfiguration configuration = new SecurityConfiguration()
                .corsConfigurationSource("https://finsight-ui.onrender.com, https://preview.example.test")
                .getCorsConfiguration(new MockHttpServletRequest("GET", "/api/transactions"));

        assertThat(configuration).isNotNull();
        assertThat(configuration.getAllowedOrigins())
                .containsExactly("https://finsight-ui.onrender.com", "https://preview.example.test");
        assertThat(configuration.getAllowedMethods()).contains("OPTIONS", "GET", "POST");
    }

    @Test
    void doesNotAllowCrossOriginRequestsWithoutConfiguredOrigins() {
        CorsConfiguration configuration = new SecurityConfiguration()
                .corsConfigurationSource("")
                .getCorsConfiguration(new MockHttpServletRequest("GET", "/api/transactions"));

        assertThat(configuration).isNotNull();
        assertThat(configuration.getAllowedOrigins()).isEmpty();
    }
}
