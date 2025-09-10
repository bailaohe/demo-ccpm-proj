package com.demo.todo.dto.response;

import com.demo.todo.dto.UserDto;

/**
 * 登录响应
 */
public class LoginResponse {
    private String accessToken;
    private String tokenType = "Bearer";
    private UserDto user;

    // 默认构造函数
    public LoginResponse() {}

    // 构造函数
    public LoginResponse(String accessToken, UserDto user) {
        this.accessToken = accessToken;
        this.user = user;
    }

    // Getters and Setters
    public String getAccessToken() {
        return accessToken;
    }

    public void setAccessToken(String accessToken) {
        this.accessToken = accessToken;
    }

    public String getTokenType() {
        return tokenType;
    }

    public void setTokenType(String tokenType) {
        this.tokenType = tokenType;
    }

    public UserDto getUser() {
        return user;
    }

    public void setUser(UserDto user) {
        this.user = user;
    }
}