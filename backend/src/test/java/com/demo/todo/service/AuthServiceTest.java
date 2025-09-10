package com.demo.todo.service;

import com.demo.todo.dto.UserDto;
import com.demo.todo.dto.request.LoginRequest;
import com.demo.todo.dto.request.RegisterRequest;
import com.demo.todo.dto.response.LoginResponse;
import com.demo.todo.entity.User;
import com.demo.todo.exception.BusinessException;
import com.demo.todo.exception.AuthenticationException;
import com.demo.todo.repository.UserRepository;
import com.demo.todo.util.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * AuthService测试
 */
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtUtil jwtUtil;

    @InjectMocks
    private AuthService authService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    @Test
    void testRegisterSuccess() {
        // Given
        RegisterRequest request = new RegisterRequest("testuser", "test@example.com", "password123");
        User savedUser = new User("testuser", "test@example.com", "hashedpassword");
        savedUser.setId(UUID.randomUUID());

        when(userRepository.existsByUsername("testuser")).thenReturn(false);
        when(userRepository.existsByEmail("test@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hashedpassword");
        when(userRepository.save(any(User.class))).thenReturn(savedUser);

        // When
        UserDto result = authService.register(request);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.getUsername()).isEqualTo("testuser");
        assertThat(result.getEmail()).isEqualTo("test@example.com");
        verify(userRepository).save(any(User.class));
    }

    @Test
    void testRegisterWithExistingUsername() {
        // Given
        RegisterRequest request = new RegisterRequest("existinguser", "test@example.com", "password123");
        when(userRepository.existsByUsername("existinguser")).thenReturn(true);

        // When & Then
        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(BusinessException.class)
                .hasMessage("用户名已存在");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testRegisterWithExistingEmail() {
        // Given
        RegisterRequest request = new RegisterRequest("testuser", "existing@example.com", "password123");
        when(userRepository.existsByUsername("testuser")).thenReturn(false);
        when(userRepository.existsByEmail("existing@example.com")).thenReturn(true);

        // When & Then
        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(BusinessException.class)
                .hasMessage("邮箱已存在");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testLoginSuccess() {
        // Given
        LoginRequest request = new LoginRequest("testuser", "password123");
        User user = new User("testuser", "test@example.com", "hashedpassword");
        user.setId(UUID.randomUUID());

        when(userRepository.findByUsername("testuser")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "hashedpassword")).thenReturn(true);
        when(jwtUtil.generateToken(user.getId(), user.getUsername())).thenReturn("jwt-token");

        // When
        LoginResponse result = authService.login(request);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.getAccessToken()).isEqualTo("jwt-token");
        assertThat(result.getUser().getUsername()).isEqualTo("testuser");
    }

    @Test
    void testLoginWithInvalidUsername() {
        // Given
        LoginRequest request = new LoginRequest("nonexistent", "password123");
        when(userRepository.findByUsername("nonexistent")).thenReturn(Optional.empty());

        // When & Then
        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(AuthenticationException.class)
                .hasMessage("用户名或密码错误");
    }

    @Test
    void testLoginWithInvalidPassword() {
        // Given
        LoginRequest request = new LoginRequest("testuser", "wrongpassword");
        User user = new User("testuser", "test@example.com", "hashedpassword");

        when(userRepository.findByUsername("testuser")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongpassword", "hashedpassword")).thenReturn(false);

        // When & Then
        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(AuthenticationException.class)
                .hasMessage("用户名或密码错误");

        verify(jwtUtil, never()).generateToken(any(), anyString());
    }
}