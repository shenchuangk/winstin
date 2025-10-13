package com.kucun;

import java.util.Collections;
import java.util.List;

public class SimpleTest {
    
    public static void main(String[] args) {
        // Test Collections.emptyList()
        List<String> emptyList = Collections.emptyList();
        System.out.println("Collections.emptyList() works: " + emptyList.isEmpty());
        
        System.out.println("Java version: " + System.getProperty("java.version"));
    }
}