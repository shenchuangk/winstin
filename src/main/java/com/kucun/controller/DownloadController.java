package com.kucun.controller;

import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
@RestController
public class DownloadController {
    
    // 定义文件存储的根目录（使用绝对路径）
    private static final String DOWNLOAD_ROOT = "D:\\downloads\\";
    
    @GetMapping("/download/{filename}")
    public ResponseEntity<InputStreamResource> downloadFile(
            @PathVariable String filename) throws Exception {
        
        // 构建完整的文件路径
        Path filePath = Paths.get(DOWNLOAD_ROOT + filename);
        File file = filePath.toFile();
        
        // 检查文件是否存在
        if (!file.exists()) {
            throw new FileNotFoundException("File not found: " + filePath);
        }
        
        // 创建文件输入流
        InputStream inputStream = new FileInputStream(file);
        
        // 设置响应头
        HttpHeaders headers = new HttpHeaders();
        headers.add(HttpHeaders.CONTENT_DISPOSITION, 
                   "attachment; filename=" + filename);
        
        // 获取文件类型
        String contentType = Files.probeContentType(filePath);
        if (contentType == null) {
            contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
        }
        
        return ResponseEntity.ok()
                .headers(headers)
                .contentType(MediaType.parseMediaType(contentType))
                .body(new InputStreamResource(inputStream));
    }
}
