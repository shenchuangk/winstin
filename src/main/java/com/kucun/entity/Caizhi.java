package com.kucun.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;
import com.kucun.dto.validation.UniqueEntity;

/**
 * 板材材质
 * @author Administrator
 *
 */
@Entity
@Table(name="caizhi", uniqueConstraints = {
    @UniqueConstraint(columnNames = "name")
    		})
@UniqueEntity(
    repositoryName = "caizhi",
    fields = {"name"},
    message = "材质已存在"
)
@JsonSerialize(using = FullEntitySerializer.class) 
public class Caizhi extends EntityBasis{

	

	
	private String name;
	
	
	
	public String getName() {
		return name;
	}

	public void setName(String name) {
		this.name = name;
	}



	



}