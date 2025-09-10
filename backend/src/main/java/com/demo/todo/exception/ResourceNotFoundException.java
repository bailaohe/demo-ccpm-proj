package com.demo.todo.exception;

/**
 * 资源未找到异常
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }

    public ResourceNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }

    public static ResourceNotFoundException task() {
        return new ResourceNotFoundException("任务不存在");
    }

    public static ResourceNotFoundException category() {
        return new ResourceNotFoundException("分类不存在");
    }

    public static ResourceNotFoundException user() {
        return new ResourceNotFoundException("用户不存在");
    }

    public static ResourceNotFoundException session() {
        return new ResourceNotFoundException("会话不存在或已过期");
    }
}