package com.kucun.dto;

import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.databind.JsonSerializer;
import com.fasterxml.jackson.databind.SerializerProvider;
import com.kucun.entity.EntityBasis;
import org.hibernate.proxy.HibernateProxy;
import org.hibernate.proxy.LazyInitializer;

import java.io.IOException;
import java.lang.reflect.Field;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;

public class FullEntitySerializer extends JsonSerializer {

    // 解包Hibernate代理对象：不强制初始化，避免 LazyInitializationException
    private Object unproxy(Object value) {
        if (value instanceof HibernateProxy) {
            LazyInitializer initializer = ((HibernateProxy) value).getHibernateLazyInitializer();
            if (!initializer.isUninitialized()) {
                // 只有在已初始化的情况下才获取目标对象
                return initializer.getImplementation();
            }
        }
        return value;
    }

    // 安全读取实体或代理的ID（不初始化代理）
    private Integer safeGetId(Object value) {
        if (value instanceof HibernateProxy) {
            LazyInitializer initializer = ((HibernateProxy) value).getHibernateLazyInitializer();
            Object id = initializer.getIdentifier();
            return (id instanceof Number) ? ((Number) id).intValue() : null;
        }
        if (value instanceof EntityBasis) {
            return ((EntityBasis) value).getId();
        }
        return null;
    }

    @Override
    public void serialize(Object value, JsonGenerator gen, SerializerProvider provider) throws IOException {
        // 解包代理对象
        value = unproxy(value);
        if (value != null && value.getClass().getName().startsWith("java.lang.reflect")) {
            gen.writeNull();
            return;
        }
        if (value instanceof List) {
            handleEntityBasisList((List) value, gen, provider);
        } else if (value instanceof EntityBasis) {
            handleSingleEntityBasis((EntityBasis) value, gen, provider);
        } else {
            provider.defaultSerializeValue(value, gen);
        }
    }

    private void handleSingleEntityBasis(EntityBasis entity, JsonGenerator gen, SerializerProvider provider) throws IOException {
        gen.writeStartObject();
        List<Field> fields = getAllFields(entity.getClass());
        for (Field field : fields) {
            field.setAccessible(true);
            String fieldName = field.getName();
            if ("hibernateLazyInitializer".equals(fieldName) || "handler".equals(fieldName)) {
                continue;
            }
            try {
                Object fieldValue = field.get(entity);
                // 不初始化代理，安全序列化
                if (fieldValue != null && fieldValue.getClass().getName().startsWith("java.lang.reflect")) {
                    continue;
                }
                if (fieldValue instanceof HibernateProxy || fieldValue instanceof EntityBasis) {
                    Integer id = safeGetId(fieldValue);
                    if (id != null) {
                        Map<String, Object> map = new HashMap<>();
                        map.put("id", id);
                        gen.writeObjectField(fieldName, map);
                    } else {
                        gen.writeObjectField(fieldName, null);
                    }
                } else if (fieldValue instanceof List) {
                    handleEntityBasisListField((List) fieldValue, fieldName, gen);
                } else {
                    gen.writeFieldName(fieldName);
                    provider.defaultSerializeValue(fieldValue, gen);
                }
            } catch (IllegalAccessException e) {
                gen.writeFieldName(fieldName);
                gen.writeNull();
            } catch (StackOverflowError e) {
                gen.writeFieldName(fieldName);
                gen.writeString("[Circular Reference]");
            }
        }
        gen.writeEndObject();
    }

    // 修改点1: 处理整个列表对象（如顶级列表）
    private void handleEntityBasisList(List list, JsonGenerator gen, SerializerProvider provider) throws IOException {
        // 直接写入空数组 [] 如果列表为null
        if (list == null) {
            gen.writeStartArray();
            gen.writeEndArray();
            return;
        }
        gen.writeStartArray();
        for (Object item : list) {
            // 不初始化代理，逐项安全序列化
            if (item instanceof EntityBasis) {
                handleSingleEntityBasis((EntityBasis) item, gen, provider);
            } else if (item instanceof HibernateProxy) {
                Integer id = safeGetId(item);
                gen.writeStartObject();
                if (id != null) gen.writeNumberField("id", id);
                gen.writeEndObject();
            } else {
                provider.defaultSerializeValue(item, gen);
            }
        }
        gen.writeEndArray();
    }

    // 修改点2: 处理实体类中的列表字段
    private void handleEntityBasisListField(List list, String fieldName, JsonGenerator gen) throws IOException {
        // 处理集合字段，如果集合不为空则序列化内容
        gen.writeFieldName(fieldName);
        if (list == null || list.isEmpty()) {
            gen.writeStartArray();
            gen.writeEndArray();
        } else {
            gen.writeStartArray();
            for (Object item : list) {
                if (item instanceof EntityBasis) {
                       Integer id = safeGetId(item);
                    gen.writeStartObject();
                    if (id != null) gen.writeNumberField("id", id);
                    gen.writeEndObject();
                } else if (item instanceof HibernateProxy) {
                    Integer id = safeGetId(item);
                    gen.writeStartObject();
                    if (id != null) gen.writeNumberField("id", id);
                    gen.writeEndObject();
                } else {
                    gen.writeObject(item);
                }
            }
            gen.writeEndArray();
        }
    }

    private List<Field> getAllFields(Class<?> type) {
        List<Field> fields = new ArrayList<>();
        Class<?> current = type;
        while (current != null && current != Object.class) {
            fields.addAll(Arrays.asList(current.getDeclaredFields()));
            current = current.getSuperclass();
        }
        return fields;
    }
}