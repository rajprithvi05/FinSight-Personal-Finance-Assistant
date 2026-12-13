package com.finsight.security;

import com.finsight.user.User;
import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;

import java.util.Base64;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

    private static final String SECRET = Base64.getEncoder()
            .encodeToString("finsight-test-secret-key-at-least-thirty-two-bytes".getBytes());

    @Test
    void generatedTokenContainsTheUserIdAsItsSubject() {
        JwtService jwtService = new JwtService(new JwtProperties(SECRET, 900_000));
        UserPrincipal principal = UserPrincipal.from(
                User.create("user@example.com", "bcrypt-hash")
        );

        String token = jwtService.generateToken(principal);

        assertThat(jwtService.extractUserId(token)).isEqualTo(principal.getId());
    }

    @Test
    void rejectsTokenWhoseSignatureWasChanged() {
        JwtService jwtService = new JwtService(new JwtProperties(SECRET, 900_000));
        UserPrincipal principal = UserPrincipal.from(
                User.create("user@example.com", "bcrypt-hash")
        );
        String token = jwtService.generateToken(principal);
        String tamperedToken = token.substring(0, token.length() - 1) + (token.endsWith("a") ? "b" : "a");

        assertThatThrownBy(() -> jwtService.extractUserId(tamperedToken))
                .isInstanceOf(JwtException.class);
    }
}
