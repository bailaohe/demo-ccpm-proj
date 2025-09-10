package com.demo.todo.service;

import com.demo.todo.dto.CategoryDto;
import com.demo.todo.dto.request.CreateCategoryRequest;
import com.demo.todo.entity.Category;
import com.demo.todo.exception.BusinessException;
import com.demo.todo.exception.ResourceNotFoundException;
import com.demo.todo.repository.CategoryRepository;
import com.demo.todo.util.DtoConverter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * 分类服务
 */
@Service
@Transactional
public class CategoryService {

    @Autowired
    private CategoryRepository categoryRepository;

    /**
     * 获取所有分类
     */
    @Transactional(readOnly = true)
    public List<CategoryDto> getAllCategories() {
        return categoryRepository.findAllByOrderByCreatedAtAsc()
                .stream()
                .map(DtoConverter::toCategoryDto)
                .collect(Collectors.toList());
    }

    /**
     * 根据ID获取分类
     */
    @Transactional(readOnly = true)
    public Optional<CategoryDto> getCategoryById(UUID id) {
        return categoryRepository.findById(id)
                .map(DtoConverter::toCategoryDto);
    }

    /**
     * 创建分类
     */
    public CategoryDto createCategory(CreateCategoryRequest request) {
        // 检查分类名是否已存在
        if (categoryRepository.existsByName(request.getName())) {
            throw new BusinessException("分类名称已存在");
        }

        Category category = new Category();
        category.setName(request.getName());
        category.setColor(request.getColor());
        category.setIcon(request.getIcon());

        Category savedCategory = categoryRepository.save(category);
        return DtoConverter.toCategoryDto(savedCategory);
    }

    /**
     * 更新分类
     */
    public CategoryDto updateCategory(UUID id, CreateCategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(ResourceNotFoundException::category);

        // 如果名称有变化，检查新名称是否已存在
        if (!category.getName().equals(request.getName()) && 
            categoryRepository.existsByName(request.getName())) {
            throw new BusinessException("分类名称已存在");
        }

        category.setName(request.getName());
        category.setColor(request.getColor());
        category.setIcon(request.getIcon());

        Category savedCategory = categoryRepository.save(category);
        return DtoConverter.toCategoryDto(savedCategory);
    }

    /**
     * 删除分类
     */
    public void deleteCategory(UUID id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(ResourceNotFoundException::category);
        
        categoryRepository.delete(category);
    }

    /**
     * 根据ID查找分类实体（内部使用）
     */
    @Transactional(readOnly = true)
    public Optional<Category> findById(UUID id) {
        return categoryRepository.findById(id);
    }
}