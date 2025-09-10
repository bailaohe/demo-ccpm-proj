package com.demo.todo.exception;

/**
 * 认证异常
 */
public class AuthenticationException extends RuntimeException {

    public AuthenticationException(String message) {
        super(message);
    }

    public AuthenticationException(String message, Throwable cause) {
        super(message, cause);
    }

    public static AuthenticationException invalidCredentials() {
        return new AuthenticationException("用户名或密码错误");
    }

    public static AuthenticationException tokenExpired() {
        return new AuthenticationException("令牌已过期，请重新登录");
    }

    public static AuthenticationException invalidToken() {
        return new AuthenticationException("无效的令牌");
    }

    public static AuthenticationException missingToken() {
        return new AuthenticationException("缺少认证令牌");
    }
}