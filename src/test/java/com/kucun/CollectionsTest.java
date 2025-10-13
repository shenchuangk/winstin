package com.kucun;

import java.util.Collections;
import java.util.List;

/**
 * 测试Collections.emptyList()兼容性
 */
public class CollectionsTest {
    
    public static void main(String[] args) {
        // 测试Collections.emptyList()
        List<String> emptyList = Collections.emptyList();
        System.out.println("Collections.emptyList() 工作正常: " + emptyList.isEmpty());
        
        // 测试List.of() - Java 9+
        try {
          // List<String> listOf = List.of();
         //  System.out.println("List.of() 可用: " + listOf.isEmpty());
        } catch (Exception e) {
            System.out.println("List.of() 不可用: " + e.getMessage());
        }
        
        System.out.println("Java版本: " + System.getProperty("java.version"));
    }
}