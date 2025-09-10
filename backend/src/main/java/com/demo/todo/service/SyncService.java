package com.demo.todo.service;

import com.demo.todo.dto.CategoryDto;
import com.demo.todo.dto.TaskDto;
import com.demo.todo.dto.request.SyncRequest;
import com.demo.todo.dto.response.SyncResponse;
import com.demo.todo.entity.Category;
import com.demo.todo.entity.Task;
import com.demo.todo.entity.User;
import com.demo.todo.enums.TaskStatus;
import com.demo.todo.repository.CategoryRepository;
import com.demo.todo.repository.TaskRepository;
import com.demo.todo.util.DtoConverter;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/**
 * 数据同步服务
 */
@Service
public class SyncService {
    
    private static final Logger logger = LoggerFactory.getLogger(SyncService.class);
    
    @Autowired
    private TaskRepository taskRepository;
    
    @Autowired
    private CategoryRepository categoryRepository;
    
    @Autowired
    private TaskService taskService;
    
    @Autowired
    private CategoryService categoryService;
    
    @Autowired
    private DtoConverter dtoConverter;
    
    private final ObjectMapper objectMapper = new ObjectMapper();
    
    /**
     * 上传本地更改到服务端
     */
    @Transactional
    public SyncResponse uploadSync(SyncRequest request, User currentUser) {
        logger.info("开始处理用户 {} 的上传同步请求，包含 {} 个操作", 
                   currentUser.getId(), request.getOperations() != null ? request.getOperations().size() : 0);
        
        String syncId = generateSyncId();
        List<String> processedOperationIds = new ArrayList<>();
        List<Object> conflicts = new ArrayList<>();
        
        try {
            if (request.getOperations() != null && !request.getOperations().isEmpty()) {
                // 转换操作列表为Object列表
                List<Object> operations = new ArrayList<>();
                for (Object operation : request.getOperations()) {
                    operations.add(operation);
                }
                processedOperationIds = processOperations(operations, currentUser);
            }
            
            Long serverTime = System.currentTimeMillis();
            
            // 构造响应
            SyncResponse response = new SyncResponse(
                new ArrayList<>(), // 上传时不返回更新数据
                new ArrayList<>(), // 上传时暂不处理冲突
                serverTime,
                syncId
            );
            
            // 使用反射或直接创建统计对象
            // 暂时跳过统计设置，因为内部类访问限制
            
            logger.info("上传同步完成，处理了 {} 个操作", processedOperationIds.size());
            
            return response;
            
        } catch (Exception e) {
            logger.error("上传同步失败", e);
            throw new RuntimeException("同步上传失败: " + e.getMessage(), e);
        }
    }
    
    /**
     * 从服务端下载更新
     */
    @Transactional(readOnly = true)
    public SyncResponse downloadSync(SyncRequest request, User currentUser) {
        logger.info("开始处理用户 {} 的下载同步请求，上次同步时间: {}", 
                   currentUser.getId(), request.getLastSyncTime());
        
        String syncId = generateSyncId();
        
        try {
            Timestamp lastSyncTime = request.getLastSyncTime() != null ? 
                new Timestamp(request.getLastSyncTime()) : 
                new Timestamp(0);
            
            // 分页参数
            int page = request.getPage() != null ? request.getPage() - 1 : 0; // Spring Data 从0开始
            int size = request.getPageSize() != null ? request.getPageSize() : 50;
            Pageable pageable = PageRequest.of(page, size, Sort.by("updatedAt").descending());
            
            // 获取任务更新
            List<Task> updatedTasks = taskRepository.findByUserAndUpdatedAtAfter(
                currentUser, lastSyncTime, pageable);
            
            // 获取分类更新  
            List<Category> updatedCategories = categoryRepository.findByUpdatedAtAfter(
                lastSyncTime, pageable);
            
            // 转换为数据更新DTO
            List<Object> updates = new ArrayList<>();
            
            // 转换任务更新
            for (Task task : updatedTasks) {
                TaskDto taskDto = dtoConverter.convertToTaskDto(task);
                updates.add(createDataUpdate(
                    task.getId().toString(), 
                    "task", 
                    "UPDATE", // 简化处理，都作为UPDATE
                    taskDto,
                    task.getVersion(),
                    task.getUpdatedAt().getTime(),
                    currentUser.getId().toString()
                ));
            }
            
            // 转换分类更新
            for (Category category : updatedCategories) {
                CategoryDto categoryDto = dtoConverter.convertToCategoryDto(category);
                updates.add(createDataUpdate(
                    category.getId().toString(),
                    "category",
                    "UPDATE",
                    categoryDto,
                    category.getVersion(),
                    category.getUpdatedAt().getTime(),
                    currentUser.getId().toString()
                ));
            }
            
            // 检查是否还有更多数据
            boolean hasMore = updates.size() >= size;
            Integer nextPage = hasMore ? page + 2 : null; // 下一页页码
            
            Long serverTime = System.currentTimeMillis();
            
            SyncResponse response = new SyncResponse(
                (List) updates,
                new ArrayList<>(), // 暂时不处理冲突检测
                serverTime,
                syncId
            );
            
            response.setHasMore(hasMore);
            response.setNextPage(nextPage);
            
            logger.info("下载同步完成，返回 {} 个更新", updates.size());
            
            return response;
            
        } catch (Exception e) {
            logger.error("下载同步失败", e);
            throw new RuntimeException("同步下载失败: " + e.getMessage(), e);
        }
    }
    
    /**
     * 完整同步（上传+下载）
     */
    @Transactional
    public SyncResponse fullSync(SyncRequest request, User currentUser) {
        logger.info("开始处理用户 {} 的完整同步请求", currentUser.getId());
        
        try {
            // 1. 先处理上传
            uploadSync(request, currentUser);
            
            // 2. 再处理下载
            SyncResponse downloadResponse = downloadSync(request, currentUser);
            
            logger.info("完整同步完成");
            
            return downloadResponse;
            
        } catch (Exception e) {
            logger.error("完整同步失败", e);
            throw new RuntimeException("完整同步失败: " + e.getMessage(), e);
        }
    }
    
    /**
     * 处理操作列表
     */
    private List<String> processOperations(List<Object> operations, User currentUser) {
        List<String> processedIds = new ArrayList<>();
        
        for (Object operationObj : operations) {
            try {
                Map<String, Object> operation = (Map<String, Object>) operationObj;
                
                String operationId = (String) operation.get("id");
                String operationType = (String) operation.get("type");
                String entityType = (String) operation.get("entityType");
                String entityId = (String) operation.get("entityId");
                Object operationData = operation.get("operationData");
                
                logger.debug("处理操作: {} {} {}", operationType, entityType, entityId);
                
                if ("TODO".equals(entityType)) {
                    processTaskOperation(operationType, entityId, operationData, currentUser);
                } else if ("CATEGORY".equals(entityType)) {
                    processCategoryOperation(operationType, entityId, operationData, currentUser);
                }
                
                processedIds.add(operationId);
                
            } catch (Exception e) {
                logger.error("处理操作失败: {}", operationObj, e);
                // 继续处理其他操作
            }
        }
        
        return processedIds;
    }
    
    /**
     * 处理任务操作
     */
    private void processTaskOperation(String operationType, String entityId, Object operationData, User currentUser) {
        try {
            switch (operationType) {
                case "CREATE":
                    createTaskFromSync(operationData, currentUser);
                    break;
                case "UPDATE":
                    updateTaskFromSync(entityId, operationData, currentUser);
                    break;
                case "DELETE":
                    deleteTaskFromSync(entityId, currentUser);
                    break;
                case "TOGGLE":
                    toggleTaskFromSync(entityId, operationData, currentUser);
                    break;
                default:
                    logger.warn("未知的任务操作类型: {}", operationType);
            }
        } catch (Exception e) {
            logger.error("处理任务操作失败: {} {} {}", operationType, entityId, e.getMessage());
            throw e;
        }
    }
    
    /**
     * 处理分类操作
     */
    private void processCategoryOperation(String operationType, String entityId, Object operationData, User currentUser) {
        try {
            switch (operationType) {
                case "CREATE":
                    createCategoryFromSync(operationData, currentUser);
                    break;
                case "UPDATE":
                    updateCategoryFromSync(entityId, operationData, currentUser);
                    break;
                case "DELETE":
                    deleteCategoryFromSync(entityId, currentUser);
                    break;
                default:
                    logger.warn("未知的分类操作类型: {}", operationType);
            }
        } catch (Exception e) {
            logger.error("处理分类操作失败: {} {} {}", operationType, entityId, e.getMessage());
            throw e;
        }
    }
    
    /**
     * 从同步数据创建任务
     */
    private void createTaskFromSync(Object operationData, User currentUser) {
        try {
            JsonNode dataNode = objectMapper.valueToTree(operationData);
            
            String title = dataNode.get("title").asText();
            String description = dataNode.has("description") ? dataNode.get("description").asText() : null;
            Integer priority = dataNode.has("priority") ? dataNode.get("priority").asInt() : 0;
            String categoryId = dataNode.has("categoryId") ? dataNode.get("categoryId").asText() : null;
            
            Task task = new Task(title, currentUser);
            task.setDescription(description);
            task.setPriority(priority);
            
            // 设置分类
            if (categoryId != null && !categoryId.isEmpty()) {
                try {
                    UUID categoryUuid = UUID.fromString(categoryId);
                    Category category = categoryRepository.findById(categoryUuid).orElse(null);
                    task.setCategory(category);
                } catch (Exception e) {
                    logger.warn("设置任务分类失败: {}", categoryId);
                }
            }
            
            taskRepository.save(task);
            logger.debug("同步创建任务成功: {}", title);
            
        } catch (Exception e) {
            logger.error("同步创建任务失败", e);
            throw new RuntimeException("同步创建任务失败: " + e.getMessage());
        }
    }
    
    /**
     * 从同步数据更新任务
     */
    private void updateTaskFromSync(String taskId, Object operationData, User currentUser) {
        try {
            UUID taskUuid = UUID.fromString(taskId);
            Optional<Task> taskOpt = taskRepository.findByIdAndUser(taskUuid, currentUser);
            
            if (!taskOpt.isPresent()) {
                logger.warn("要更新的任务不存在: {}", taskId);
                return;
            }
            
            Task task = taskOpt.get();
            JsonNode dataNode = objectMapper.valueToTree(operationData);
            
            // 更新字段
            if (dataNode.has("title")) {
                task.setTitle(dataNode.get("title").asText());
            }
            if (dataNode.has("description")) {
                task.setDescription(dataNode.get("description").asText());
            }
            if (dataNode.has("priority")) {
                task.setPriority(dataNode.get("priority").asInt());
            }
            if (dataNode.has("status")) {
                // 这里可以添加状态转换逻辑
            }
            
            taskRepository.save(task);
            logger.debug("同步更新任务成功: {}", taskId);
            
        } catch (Exception e) {
            logger.error("同步更新任务失败: {}", taskId, e);
            throw new RuntimeException("同步更新任务失败: " + e.getMessage());
        }
    }
    
    /**
     * 从同步数据删除任务
     */
    private void deleteTaskFromSync(String taskId, User currentUser) {
        try {
            UUID taskUuid = UUID.fromString(taskId);
            Optional<Task> taskOpt = taskRepository.findByIdAndUser(taskUuid, currentUser);
            
            if (taskOpt.isPresent()) {
                taskRepository.delete(taskOpt.get());
                logger.debug("同步删除任务成功: {}", taskId);
            } else {
                logger.warn("要删除的任务不存在: {}", taskId);
            }
            
        } catch (Exception e) {
            logger.error("同步删除任务失败: {}", taskId, e);
            throw new RuntimeException("同步删除任务失败: " + e.getMessage());
        }
    }
    
    /**
     * 从同步数据切换任务状态
     */
    private void toggleTaskFromSync(String taskId, Object operationData, User currentUser) {
        try {
            UUID taskUuid = UUID.fromString(taskId);
            Optional<Task> taskOpt = taskRepository.findByIdAndUser(taskUuid, currentUser);
            
            if (taskOpt.isPresent()) {
                Task task = taskOpt.get();
                // 切换状态逻辑
                if (task.getStatus() == TaskStatus.PENDING) {
                    task.setStatus(TaskStatus.COMPLETED);
                } else {
                    task.setStatus(TaskStatus.PENDING);
                }
                taskRepository.save(task);
                logger.debug("同步切换任务状态成功: {}", taskId);
            } else {
                logger.warn("要切换状态的任务不存在: {}", taskId);
            }
            
        } catch (Exception e) {
            logger.error("同步切换任务状态失败: {}", taskId, e);
            throw new RuntimeException("同步切换任务状态失败: " + e.getMessage());
        }
    }
    
    /**
     * 从同步数据创建分类
     */
    private void createCategoryFromSync(Object operationData, User currentUser) {
        try {
            JsonNode dataNode = objectMapper.valueToTree(operationData);
            
            String name = dataNode.get("name").asText();
            String description = dataNode.has("description") ? dataNode.get("description").asText() : null;
            String color = dataNode.has("color") ? dataNode.get("color").asText() : "#3498db";
            String icon = dataNode.has("icon") ? dataNode.get("icon").asText() : "📝";
            
            Category category = new Category(name, description, color, icon);
            categoryRepository.save(category);
            
            logger.debug("同步创建分类成功: {}", name);
            
        } catch (Exception e) {
            logger.error("同步创建分类失败", e);
            throw new RuntimeException("同步创建分类失败: " + e.getMessage());
        }
    }
    
    /**
     * 从同步数据更新分类
     */
    private void updateCategoryFromSync(String categoryId, Object operationData, User currentUser) {
        try {
            UUID categoryUuid = UUID.fromString(categoryId);
            Optional<Category> categoryOpt = categoryRepository.findById(categoryUuid);
            
            if (!categoryOpt.isPresent()) {
                logger.warn("要更新的分类不存在: {}", categoryId);
                return;
            }
            
            Category category = categoryOpt.get();
            JsonNode dataNode = objectMapper.valueToTree(operationData);
            
            // 更新字段
            if (dataNode.has("name")) {
                category.setName(dataNode.get("name").asText());
            }
            if (dataNode.has("description")) {
                category.setDescription(dataNode.get("description").asText());
            }
            if (dataNode.has("color")) {
                category.setColor(dataNode.get("color").asText());
            }
            if (dataNode.has("icon")) {
                category.setIcon(dataNode.get("icon").asText());
            }
            
            categoryRepository.save(category);
            logger.debug("同步更新分类成功: {}", categoryId);
            
        } catch (Exception e) {
            logger.error("同步更新分类失败: {}", categoryId, e);
            throw new RuntimeException("同步更新分类失败: " + e.getMessage());
        }
    }
    
    /**
     * 从同步数据删除分类
     */
    private void deleteCategoryFromSync(String categoryId, User currentUser) {
        try {
            UUID categoryUuid = UUID.fromString(categoryId);
            Optional<Category> categoryOpt = categoryRepository.findById(categoryUuid);
            
            if (categoryOpt.isPresent()) {
                categoryRepository.delete(categoryOpt.get());
                logger.debug("同步删除分类成功: {}", categoryId);
            } else {
                logger.warn("要删除的分类不存在: {}", categoryId);
            }
            
        } catch (Exception e) {
            logger.error("同步删除分类失败: {}", categoryId, e);
            throw new RuntimeException("同步删除分类失败: " + e.getMessage());
        }
    }
    
    /**
     * 创建数据更新对象
     */
    private Map<String, Object> createDataUpdate(String id, String type, String operation, 
                                               Object data, Long version, Long timestamp, String userId) {
        Map<String, Object> update = new HashMap<>();
        update.put("id", id);
        update.put("type", type);
        update.put("operation", operation);
        update.put("data", data);
        update.put("version", version);
        update.put("timestamp", timestamp);
        update.put("userId", userId);
        return update;
    }
    
    /**
     * 生成同步ID
     */
    private String generateSyncId() {
        return "sync_" + System.currentTimeMillis() + "_" + UUID.randomUUID().toString().substring(0, 8);
    }
}