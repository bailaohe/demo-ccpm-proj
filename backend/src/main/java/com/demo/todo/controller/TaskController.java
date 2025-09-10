package com.demo.todo.controller;

import com.demo.todo.dto.TaskDto;
import com.demo.todo.dto.request.CreateTaskRequest;
import com.demo.todo.dto.request.UpdateTaskRequest;
import com.demo.todo.dto.response.ApiResponse;
import com.demo.todo.entity.User;
import com.demo.todo.enums.TaskStatus;
import com.demo.todo.exception.AuthenticationException;
import com.demo.todo.exception.ResourceNotFoundException;
import com.demo.todo.service.AuthService;
import com.demo.todo.service.TaskService;
import com.demo.todo.util.JwtUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * 任务控制器
 */
@Tag(name = "任务管理", description = "待办事项CRUD相关接口")
@RestController
@RequestMapping("/api/tasks")
@SecurityRequirement(name = "Bearer Authentication")
public class TaskController {

    @Autowired
    private TaskService taskService;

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
     * 获取任务列表（分页）
     */
    @Operation(summary = "获取任务列表", description = "分页获取当前用户的任务列表，支持按分类和状态过滤")
    @GetMapping
    public ResponseEntity<ApiResponse<Page<TaskDto>>> getTasks(
            @Parameter(description = "页码，从0开始") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "每页大小") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "分类ID") @RequestParam(required = false) UUID categoryId,
            @Parameter(description = "任务状态") @RequestParam(required = false) TaskStatus status,
            HttpServletRequest request) {
        
        User user = getCurrentUser(request);
        Page<TaskDto> tasks = taskService.getUserTasks(user, page, size, categoryId, status);
        return ResponseEntity.ok(ApiResponse.success(tasks));
    }

    /**
     * 创建任务
     */
    @Operation(summary = "创建任务", description = "创建新的待办事项")
    @PostMapping
    public ResponseEntity<ApiResponse<TaskDto>> createTask(
            @Valid @RequestBody CreateTaskRequest request,
            HttpServletRequest httpRequest) {
        
        try {
            User user = getCurrentUser(httpRequest);
            TaskDto task = taskService.createTask(user, request);
            return ResponseEntity.ok(ApiResponse.success("任务创建成功", task));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * 获取任务详情
     */
    @Operation(summary = "获取任务详情", description = "根据ID获取任务详细信息")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TaskDto>> getTask(
            @Parameter(description = "任务ID") @PathVariable UUID id,
            HttpServletRequest request) {
        
        try {
            User user = getCurrentUser(request);
            Optional<TaskDto> task = taskService.getUserTaskById(user, id);
            if (task.isPresent()) {
                return ResponseEntity.ok(ApiResponse.success(task.get()));
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * 更新任务
     */
    @Operation(summary = "更新任务", description = "根据ID更新任务信息")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TaskDto>> updateTask(
            @Parameter(description = "任务ID") @PathVariable UUID id,
            @Valid @RequestBody UpdateTaskRequest request,
            HttpServletRequest httpRequest) {
        
        try {
            User user = getCurrentUser(httpRequest);
            TaskDto task = taskService.updateTask(user, id, request);
            return ResponseEntity.ok(ApiResponse.success("任务更新成功", task));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * 删除任务
     */
    @Operation(summary = "删除任务", description = "根据ID删除任务")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteTask(
            @Parameter(description = "任务ID") @PathVariable UUID id,
            HttpServletRequest request) {
        
        try {
            User user = getCurrentUser(request);
            taskService.deleteTask(user, id);
            return ResponseEntity.ok(ApiResponse.success("任务删除成功"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * 切换任务状态
     */
    @Operation(summary = "切换任务状态", description = "切换任务的完成状态")
    @PatchMapping("/{id}/toggle")
    public ResponseEntity<ApiResponse<TaskDto>> toggleTaskStatus(
            @Parameter(description = "任务ID") @PathVariable UUID id,
            HttpServletRequest request) {
        
        try {
            User user = getCurrentUser(request);
            TaskDto task = taskService.toggleTaskStatus(user, id);
            return ResponseEntity.ok(ApiResponse.success("任务状态更新成功", task));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * 获取任务统计
     */
    @Operation(summary = "获取任务统计", description = "获取当前用户的任务统计信息")
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<TaskService.TaskStats>> getTaskStats(HttpServletRequest request) {
        try {
            User user = getCurrentUser(request);
            TaskService.TaskStats stats = taskService.getUserTaskStats(user);
            return ResponseEntity.ok(ApiResponse.success(stats));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * 获取过期任务
     */
    @Operation(summary = "获取过期任务", description = "获取当前用户的过期任务列表")
    @GetMapping("/overdue")
    public ResponseEntity<ApiResponse<List<TaskDto>>> getOverdueTasks(HttpServletRequest request) {
        try {
            User user = getCurrentUser(request);
            List<TaskDto> tasks = taskService.getUserOverdueTasks(user);
            return ResponseEntity.ok(ApiResponse.success(tasks));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}