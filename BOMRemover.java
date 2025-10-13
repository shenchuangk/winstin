  import java.io.*;
import java.nio.file.*;

public class BOMRemover {
    public static void main(String[] args) throws IOException {
        Path startDir = Paths.get("src"); // 修改为你的源码目录
        removeBOMFromDirectory(startDir);
        System.out.println("BOM 移除完成");
    }

    private static void removeBOMFromDirectory(Path dir) throws IOException {
        try (DirectoryStream<Path> stream = Files.newDirectoryStream(dir)) {
            for (Path path : stream) {
                if (Files.isDirectory(path)) {
                    removeBOMFromDirectory(path); // 递归处理子目录
                } else if (path.toString().endsWith(".java")) {
                    removeBOMFromFile(path); // 处理Java文件
                }
            }
        }
    }

    private static void removeBOMFromFile(Path filePath) throws IOException {
        byte[] bytes = Files.readAllBytes(filePath);
        // 检查前3字节是否是UTF-8 BOM: EF BB BF
        if (bytes.length >= 3 && 
            (bytes[0] & 0xFF) == 0xEF && 
            (bytes[1] & 0xFF) == 0xBB && 
            (bytes[2] & 0xFF) == 0xBF) {
            
            // 创建不含BOM的新字节数组
            byte[] newBytes = new byte[bytes.length - 3];
            System.arraycopy(bytes, 3, newBytes, 0, newBytes.length);
            
            // 覆盖原文件
            Files.write(filePath, newBytes);
            System.out.println("已移除BOM: " + filePath);
        }
    }
}
