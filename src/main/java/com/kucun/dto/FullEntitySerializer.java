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

    // 解包Hibernate代理对象
    private Object unproxy(Object value) {
        if (value instanceof HibernateProxy) {
            LazyInitializer initializer = ((HibernateProxy) value).getHibernateLazyInitializer();
            return initializer.getImplementation();
        }
        return value;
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
        // 解包代理对象
        entity = (EntityBasis) unproxy(entity);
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
                // 解包字段值
                fieldValue = unproxy(fieldValue);
                if (fieldValue != null && fieldValue.getClass().getName().startsWith("java.lang.reflect")) {
                    continue;
                }
                if (fieldValue instanceof EntityBasis) {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", ((EntityBasis) fieldValue).getId());
                    gen.writeObjectField(fieldName, map);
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
            // 解包列表中的每个元素
            item = unproxy(item);
            if (item instanceof EntityBasis) {
                handleSingleEntityBasis((EntityBasis) item, gen, provider);
            } else {
                provider.defaultSerializeValue(item, gen);
            }
        }
        gen.writeEndArray();
    }

    // 修改点2: 处理实体类中的列表字段
    private void handleEntityBasisListField(List list, String fieldName, JsonGenerator gen) throws IOException {
        gen.writeFieldName(fieldName);
        // 直接写入空数组 [] 如果列表为null
        if (list == null) {
            gen.writeStartArray();
            gen.writeEndArray();
            return;
        }
        // 处理非null列表
        gen.writeStartArray();
        for (Object item : list) {
            // 解包列表中的每个元素
            item = unproxy(item);
            if (item instanceof EntityBasis) {
                gen.writeStartObject();
                gen.writeNumberField("id", ((EntityBasis) item).getId());
                gen.writeEndObject();
            }
        }
        gen.writeEndArray();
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