package com.demo.todo.dto.request;

import java.util.List;

/**
 * 同步请求DTO
 */
public class SyncRequest {
    
    /**
     * 最后同步时间戳
     */
    private Long lastSyncTime;
    
    /**
     * 待同步操作列表
     */
    private List<OfflineOperationDto> operations;
    
    /**
     * 设备ID
     */
    private String deviceId;
    
    /**
     * 客户端版本
     */
    private String clientVersion;
    
    /**
     * 页面大小
     */
    private Integer pageSize = 50;
    
    /**
     * 页码
     */
    private Integer page = 1;
    
    // 默认构造函数
    public SyncRequest() {}
    
    // Getters and Setters
    public Long getLastSyncTime() {
        return lastSyncTime;
    }
    
    public void setLastSyncTime(Long lastSyncTime) {
        this.lastSyncTime = lastSyncTime;
    }
    
    public List<OfflineOperationDto> getOperations() {
        return operations;
    }
    
    public void setOperations(List<OfflineOperationDto> operations) {
        this.operations = operations;
    }
    
    public String getDeviceId() {
        return deviceId;
    }
    
    public void setDeviceId(String deviceId) {
        this.deviceId = deviceId;
    }
    
    public String getClientVersion() {
        return clientVersion;
    }
    
    public void setClientVersion(String clientVersion) {
        this.clientVersion = clientVersion;
    }
    
    public Integer getPageSize() {
        return pageSize;
    }
    
    public void setPageSize(Integer pageSize) {
        this.pageSize = pageSize;
    }
    
    public Integer getPage() {
        return page;
    }
    
    public void setPage(Integer page) {
        this.page = page;
    }
}

/**
 * 离线操作DTO
 */
class OfflineOperationDto {
    private String id;
    private String type; // CREATE, UPDATE, DELETE, TOGGLE
    private String entityType; // TODO, CATEGORY
    private String entityId;
    private Object beforeData;
    private Object afterData;
    private Object operationData;
    private Long timestamp;
    private String status;
    private Integer retryCount;
    private Integer maxRetries;
    private String error;
    private String description;
    
    // 构造函数
    public OfflineOperationDto() {}
    
    // Getters and Setters
    public String getId() {
        return id;
    }
    
    public void setId(String id) {
        this.id = id;
    }
    
    public String getType() {
        return type;
    }
    
    public void setType(String type) {
        this.type = type;
    }
    
    public String getEntityType() {
        return entityType;
    }
    
    public void setEntityType(String entityType) {
        this.entityType = entityType;
    }
    
    public String getEntityId() {
        return entityId;
    }
    
    public void setEntityId(String entityId) {
        this.entityId = entityId;
    }
    
    public Object getBeforeData() {
        return beforeData;
    }
    
    public void setBeforeData(Object beforeData) {
        this.beforeData = beforeData;
    }
    
    public Object getAfterData() {
        return afterData;
    }
    
    public void setAfterData(Object afterData) {
        this.afterData = afterData;
    }
    
    public Object getOperationData() {
        return operationData;
    }
    
    public void setOperationData(Object operationData) {
        this.operationData = operationData;
    }
    
    public Long getTimestamp() {
        return timestamp;
    }
    
    public void setTimestamp(Long timestamp) {
        this.timestamp = timestamp;
    }
    
    public String getStatus() {
        return status;
    }
    
    public void setStatus(String status) {
        this.status = status;
    }
    
    public Integer getRetryCount() {
        return retryCount;
    }
    
    public void setRetryCount(Integer retryCount) {
        this.retryCount = retryCount;
    }
    
    public Integer getMaxRetries() {
        return maxRetries;
    }
    
    public void setMaxRetries(Integer maxRetries) {
        this.maxRetries = maxRetries;
    }
    
    public String getError() {
        return error;
    }
    
    public void setError(String error) {
        this.error = error;
    }
    
    public String getDescription() {
        return description;
    }
    
    public void setDescription(String description) {
        this.description = description;
    }
}