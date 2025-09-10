package com.demo.todo.exception;

/**
 * 授权异常
 */
public class AuthorizationException extends RuntimeException {

    public AuthorizationException(String message) {
        super(message);
    }

    public AuthorizationException(String message, Throwable cause) {
        super(message, cause);
    }

    public static AuthorizationException accessDenied() {
        return new AuthorizationException("权限不足，拒绝访问");
    }

    public static AuthorizationException resourceOwnership() {
        return new AuthorizationException("无权访问该资源");
    }
}