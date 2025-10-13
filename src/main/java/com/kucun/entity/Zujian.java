package com.kucun.entity;

import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;

@Entity
@Table(name="zujian", uniqueConstraints = {
    @UniqueConstraint(columnNames = "name")
})
@JsonSerialize(using = FullEntitySerializer.class) 
public class Zujian extends EntityBasis{

    @Column(nullable=false)
    private String name;
    
	public String getName() {
		return name;
	}

	public void setName(String name) {
		this.name = name;
	}
	  // 反向关联到产品组件
    @OneToMany(
        mappedBy = "zujian", 
        cascade = CascadeType.ALL, 
        fetch = FetchType.LAZY
    )
	private List<Chanpin_zujian> chanping_zujian;

	public List<Chanpin_zujian> getChanping_zujian() {
		return chanping_zujian;
	}

	public void setChanping_zujian(List<Chanpin_zujian> chanping_zujian) {
		this.chanping_zujian = chanping_zujian;
	}

}