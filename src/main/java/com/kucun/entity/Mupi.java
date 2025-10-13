package com.kucun.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import org.hibernate.annotations.Type;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;
import com.kucun.dto.validation.UniqueEntity;

/**
 * 木皮
 * @author Administrator
 *
 */
@Entity
@Table(name="mupi", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"name", "you"})
})
@UniqueEntity(
    repositoryName = "mupi",
    fields = {"name", "you"},
    message = "木皮已存在"
)

@JsonSerialize(using = FullEntitySerializer.class) 
public class Mupi extends EntityBasis{
	
	/**
	 * 是否有油漆
	 */
    @Column(name="you")
    // 现代Hibernate版本不需要显式的类型映射 
	private Boolean you;
    
    @Column(nullable=false)
    private String name;
    
	  public String getName() {
		return name;
	}
	public void setName(String name) {
		this.name = name;
	}


    
    
   
	
	public Mupi() {
		super();
	}
	public Boolean getYou() {
		return you;
	}
	public void setYou(Boolean you) {
		this.you = you;
	}
	
}