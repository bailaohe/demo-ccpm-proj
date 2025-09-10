package com.demo.todo.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;
import java.util.HashMap;

/**
 * 健康检查控制器
 */
@RestController
@RequestMapping("/api")
public class HealthController {

    /**
     * 健康检查端点
     */
    @GetMapping("/health")
    public Map<String, Object> health() {
        Map<String, Object> response = new HashMap<>();
        response.put("status", "UP");
        response.put("timestamp", System.currentTimeMillis());
        response.put("service", "todo-backend");
        return response;
    }

    /**
     * 基本信息端点
     */
    @GetMapping("/info")  
    public Map<String, Object> info() {
        Map<String, Object> response = new HashMap<>();
        response.put("app", "待办事项后端API");
        response.put("version", "1.0-SNAPSHOT");
        response.put("framework", "Spring Boot 3.2.0");
        return response;
    }
}