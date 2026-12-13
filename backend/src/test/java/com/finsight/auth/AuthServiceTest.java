package com.finsight.auth;

import com.finsight.category.CategoryService;
import com.finsight.security.JwtProperties;
import com.finsight.security.JwtService;
import com.finsight.security.UserPrincipal;
import com.finsight.user.User;
import com.finsight.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtService jwtService;

    @Mock
    private JwtProperties jwtProperties;

    @Mock
    private CategoryService categoryService;

    @InjectMocks
    private AuthService authService;

    @Test
    void registerNormalizesEmailHashesPasswordAndReturnsAccessToken() {
        when(jwtProperties.expirationMs()).thenReturn(900_000L);
        when(userRepository.existsByEmailIgnoreCase("user@example.com")).thenReturn(false);
        when(passwordEncoder.encode("StrongPass123!")).thenReturn("bcrypt-hash");
        when(userRepository.saveAndFlush(any(User.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken(any(UserPrincipal.class))).thenReturn("access-token");

        AuthResponse response = authService.register(
                new RegisterRequest(" User@Example.com ", "StrongPass123!")
        );

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(userCaptor.capture());
        verify(categoryService).seedDefaultCategories(userCaptor.getValue());
        assertThat(userCaptor.getValue().getEmail()).isEqualTo("user@example.com");
        assertThat(userCaptor.getValue().getPasswordHash()).isEqualTo("bcrypt-hash");
        assertThat(response.accessToken()).isEqualTo("access-token");
        assertThat(response.expiresIn()).isEqualTo(900);
        assertThat(response.user().email()).isEqualTo("user@example.com");
    }

    @Test
    void registerRejectsExistingEmailWithoutSaving() {
        when(userRepository.existsByEmailIgnoreCase("user@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(
                new RegisterRequest("USER@example.com", "StrongPass123!")
        )).isInstanceOf(EmailAlreadyExistsException.class);
    }

    @Test
    void loginReturnsUnauthorizedAuthenticationFailureForWrongCredentials() {
        when(authenticationManager.authenticate(any()))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        assertThatThrownBy(() -> authService.login(
                new LoginRequest("user@example.com", "WrongPass123!")
        )).isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void loginReturnsAccessTokenForAuthenticatedUser() {
        UserPrincipal principal = UserPrincipal.from(User.create("user@example.com", "bcrypt-hash"));
        Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(
                principal,
                null,
                principal.getAuthorities()
        );
        when(authenticationManager.authenticate(any())).thenReturn(authentication);
        when(jwtProperties.expirationMs()).thenReturn(900_000L);
        when(jwtService.generateToken(principal)).thenReturn("access-token");

        AuthResponse response = authService.login(
                new LoginRequest("USER@example.com", "StrongPass123!")
        );

        assertThat(response.accessToken()).isEqualTo("access-token");
        assertThat(response.user().email()).isEqualTo("user@example.com");
    }

    @Test
    void rejectsPasswordExceedingBcryptUtf8Limit() {
        String password = "é".repeat(37);

        assertThatThrownBy(() -> authService.register(new RegisterRequest("user@example.com", password)))
                .isInstanceOf(InvalidPasswordException.class);
    }
}
