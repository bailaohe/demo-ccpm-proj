package com.demo.todo.controller;

import com.demo.todo.dto.CategoryDto;
import com.demo.todo.dto.request.CreateCategoryRequest;
import com.demo.todo.dto.response.ApiResponse;
import com.demo.todo.service.CategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * 分类控制器
 */
@Tag(name = "分类管理", description = "任务分类相关接口")
@RestController
@RequestMapping("/api/categories")
@SecurityRequirement(name = "Bearer Authentication")
public class CategoryController {

    @Autowired
    private CategoryService categoryService;

    /**
     * 获取所有分类
     */
    @Operation(summary = "获取分类列表", description = "获取所有任务分类")
    @GetMapping
    public ResponseEntity<ApiResponse<List<CategoryDto>>> getCategories() {
        try {
            List<CategoryDto> categories = categoryService.getAllCategories();
            return ResponseEntity.ok(ApiResponse.success(categories));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * 根据ID获取分类
     */
    @Operation(summary = "获取分类详情", description = "根据ID获取分类详细信息")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CategoryDto>> getCategory(
            @Parameter(description = "分类ID") @PathVariable UUID id) {
        
        try {
            Optional<CategoryDto> category = categoryService.getCategoryById(id);
            if (category.isPresent()) {
                return ResponseEntity.ok(ApiResponse.success(category.get()));
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * 创建分类
     */
    @Operation(summary = "创建分类", description = "创建新的任务分类")
    @PostMapping
    public ResponseEntity<ApiResponse<CategoryDto>> createCategory(
            @Valid @RequestBody CreateCategoryRequest request) {
        
        try {
            CategoryDto category = categoryService.createCategory(request);
            return ResponseEntity.ok(ApiResponse.success("分类创建成功", category));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * 更新分类
     */
    @Operation(summary = "更新分类", description = "根据ID更新分类信息")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CategoryDto>> updateCategory(
            @Parameter(description = "分类ID") @PathVariable UUID id,
            @Valid @RequestBody CreateCategoryRequest request) {
        
        try {
            CategoryDto category = categoryService.updateCategory(id, request);
            return ResponseEntity.ok(ApiResponse.success("分类更新成功", category));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * 删除分类
     */
    @Operation(summary = "删除分类", description = "根据ID删除分类")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteCategory(
            @Parameter(description = "分类ID") @PathVariable UUID id) {
        
        try {
            categoryService.deleteCategory(id);
            return ResponseEntity.ok(ApiResponse.success("分类删除成功"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}