package com.demo.todo.controller;

import com.demo.todo.dto.UserDto;
import com.demo.todo.dto.response.ApiResponse;
import com.demo.todo.entity.User;
import com.demo.todo.exception.AuthenticationException;
import com.demo.todo.exception.ResourceNotFoundException;
import com.demo.todo.service.AuthService;
import com.demo.todo.service.UserService;
import com.demo.todo.util.JwtUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * 用户控制器
 */
@Tag(name = "用户管理", description = "用户资料相关接口")
@RestController
@RequestMapping("/api/user")
@SecurityRequirement(name = "Bearer Authentication")
public class UserController {

    @Autowired
    private UserService userService;

    @Autowired
    private AuthService authService;

    @Autowired
    private JwtUtil jwtUtil;

    /**
     * 获取当前用户
     */
    private User getCurrentUser(HttpServletRequest request) {
        String token = extractToken(request);
        if (token == null) {
            throw AuthenticationException.missingToken();
        }
        
        UUID userId = jwtUtil.getUserIdFromToken(token);
        return authService.findById(userId)
                .orElseThrow(ResourceNotFoundException::user);
    }

    /**
     * 从请求中提取JWT token
     */
    private String extractToken(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (bearerToken != null && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }

    /**
     * 获取用户资料
     */
    @Operation(summary = "获取用户资料", description = "获取当前登录用户的资料信息")
    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<UserDto>> getProfile(HttpServletRequest request) {
        User user = getCurrentUser(request);
        UserDto userDto = userService.getUserById(user.getId())
                .orElseThrow(ResourceNotFoundException::user);
        return ResponseEntity.ok(ApiResponse.success(userDto));
    }

    /**
     * 更新用户资料
     */
    @Operation(summary = "更新用户资料", description = "更新当前登录用户的资料信息")
    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<UserDto>> updateProfile(
            @RequestBody UpdateProfileRequest request,
            HttpServletRequest httpRequest) {
        
        User user = getCurrentUser(httpRequest);
        UserDto updatedUser = userService.updateUser(
                user.getId(), 
                request.getEmail(), 
                request.getAvatarUrl()
        );
        return ResponseEntity.ok(ApiResponse.success("资料更新成功", updatedUser));
    }

    /**
     * 更新资料请求
     */
    public static class UpdateProfileRequest {
        @Email(message = "邮箱格式不正确")
        @Size(max = 100, message = "邮箱长度不能超过100个字符")
        private String email;

        @Size(max = 500, message = "头像URL长度不能超过500个字符")
        private String avatarUrl;

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getAvatarUrl() {
            return avatarUrl;
        }

        public void setAvatarUrl(String avatarUrl) {
            this.avatarUrl = avatarUrl;
        }
    }
}