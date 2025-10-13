package com.kucun.entity;





import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
/**
 * 通信类
 * @author Administrator
 *
 */
public class Information {
	private static final ObjectMapper mapper = new ObjectMapper();
private Integer Status ;
private String text;
private Object data;
public Integer getStatus() {
	return Status;
}
public void setStatus(Integer status) {
	Status = status;
}
public String getText() {
	return text;
}
public void setText(String text) {
	this.text = text;
}
public Object getData() {
	return data;
}
public void setData(Object data) {
	this.data = data;
}
public Information(Integer status, String text, Object data) {
	super();
	Status = status;
	this.text = text;
	
	this.data = data;
}

@SuppressWarnings({"unchecked","rawtypes"})
public Information(Integer status, String text, String data,  Class T) throws Exception {
	super();
	Status = status;
	this.text = text;
	
	this.data = fromJson(data,T);
}

public Information() {
	super();
	// TODO Auto-generated constructor stub
}


public String  DataJson() throws JsonProcessingException {
	  // Java对象转JSON

	return mapper.writeValueAsString(this);
  
	
}
@SuppressWarnings("unchecked")
public  <T> T fromJson(String json, Class<T> clazz) throws Exception {
   data= mapper.readValue(json, clazz); 
   return (T) data;
}
	public static Information NewSuccess(Object data) {
		
		
		return new Information(200, "success", data);
	}
	public static Information NewSuccess(String data) {
		
		
		return new Information(200, "success", data);
	}
	public static Information Newfail(Integer status,String text,Object data) {
		
		
		return new Information(status, text, data);
	}
	public static Information NewFail(int i, String string) {
		// TODO Auto-generated method stub
		return new Information(i,string,null);
	}
	public static Information NewFail( String string) {
		// TODO Auto-generated method stub
		return new Information(400,string,null);
	}

}
