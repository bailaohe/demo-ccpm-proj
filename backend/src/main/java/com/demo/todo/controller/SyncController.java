package com.demo.todo.controller;

import com.demo.todo.dto.request.SyncRequest;
import com.demo.todo.dto.response.ApiResponse;
import com.demo.todo.dto.response.SyncResponse;
import com.demo.todo.entity.User;
import com.demo.todo.service.SyncService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * 数据同步控制器
 */
@RestController
@RequestMapping("/api/sync")
@Tag(name = "Sync", description = "数据同步相关接口")
public class SyncController {
    
    private static final Logger logger = LoggerFactory.getLogger(SyncController.class);
    
    @Autowired
    private SyncService syncService;
    
    /**
     * 上传本地更改到服务端
     */
    @PostMapping("/upload")
    @Operation(summary = "上传同步", description = "将本地更改上传到服务端")
    public ResponseEntity<ApiResponse<SyncResponse>> uploadSync(
            @RequestBody SyncRequest request,
            @Parameter(hidden = true) @AuthenticationPrincipal User currentUser) {
        
        logger.info("收到用户 {} 的上传同步请求", currentUser.getUsername());
        
        try {
            SyncResponse response = syncService.uploadSync(request, currentUser);
            
            return ResponseEntity.ok(
                ApiResponse.success("同步上传成功", response)
            );
            
        } catch (Exception e) {
            logger.error("同步上传失败", e);
            return ResponseEntity.badRequest().body(
                ApiResponse.error("同步上传失败: " + e.getMessage())
            );
        }
    }
    
    /**
     * 从服务端下载更新
     */
    @PostMapping("/download")
    @Operation(summary = "下载同步", description = "从服务端下载数据更新")
    public ResponseEntity<ApiResponse<SyncResponse>> downloadSync(
            @RequestBody SyncRequest request,
            @Parameter(hidden = true) @AuthenticationPrincipal User currentUser) {
        
        logger.info("收到用户 {} 的下载同步请求，上次同步时间: {}", 
                   currentUser.getUsername(), request.getLastSyncTime());
        
        try {
            SyncResponse response = syncService.downloadSync(request, currentUser);
            
            return ResponseEntity.ok(
                ApiResponse.success("同步下载成功", response)
            );
            
        } catch (Exception e) {
            logger.error("同步下载失败", e);
            return ResponseEntity.badRequest().body(
                ApiResponse.error("同步下载失败: " + e.getMessage())
            );
        }
    }
    
    /**
     * 完整同步（上传+下载）
     */
    @PostMapping("/full")
    @Operation(summary = "完整同步", description = "执行完整的双向同步")
    public ResponseEntity<ApiResponse<SyncResponse>> fullSync(
            @RequestBody SyncRequest request,
            @Parameter(hidden = true) @AuthenticationPrincipal User currentUser) {
        
        logger.info("收到用户 {} 的完整同步请求", currentUser.getUsername());
        
        try {
            SyncResponse response = syncService.fullSync(request, currentUser);
            
            return ResponseEntity.ok(
                ApiResponse.success("完整同步成功", response)
            );
            
        } catch (Exception e) {
            logger.error("完整同步失败", e);
            return ResponseEntity.badRequest().body(
                ApiResponse.error("完整同步失败: " + e.getMessage())
            );
        }
    }
    
    /**
     * 获取同步状态
     */
    @GetMapping("/status")
    @Operation(summary = "同步状态", description = "获取当前用户的同步状态信息")
    public ResponseEntity<ApiResponse<Object>> getSyncStatus(
            @Parameter(hidden = true) @AuthenticationPrincipal User currentUser) {
        
        try {
            // 构造同步状态信息
            long currentTime = System.currentTimeMillis();
            
            Object statusInfo = new Object() {
                public final String userId = currentUser.getId().toString();
                public final String username = currentUser.getUsername();
                public final long serverTime = currentTime;
                public final String status = "online";
                public final String version = "1.0.0";
            };
            
            return ResponseEntity.ok(
                ApiResponse.success("获取同步状态成功", statusInfo)
            );
            
        } catch (Exception e) {
            logger.error("获取同步状态失败", e);
            return ResponseEntity.badRequest().body(
                ApiResponse.error("获取同步状态失败: " + e.getMessage())
            );
        }
    }
    
    /**
     * 健康检查
     */
    @GetMapping("/health")
    @Operation(summary = "同步服务健康检查", description = "检查同步服务是否正常运行")
    public ResponseEntity<ApiResponse<Object>> healthCheck() {
        
        try {
            Object healthInfo = new Object() {
                public final String service = "sync-service";
                public final String status = "healthy";
                public final long timestamp = System.currentTimeMillis();
                public final String version = "1.0.0";
            };
            
            return ResponseEntity.ok(
                ApiResponse.success("同步服务运行正常", healthInfo)
            );
            
        } catch (Exception e) {
            logger.error("同步服务健康检查失败", e);
            return ResponseEntity.badRequest().body(
                ApiResponse.error("同步服务异常: " + e.getMessage())
            );
        }
    }
}