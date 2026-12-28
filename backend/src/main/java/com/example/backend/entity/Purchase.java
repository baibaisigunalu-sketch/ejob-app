package com.example.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "purchases")
public class Purchase {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@JsonIgnore
	@ManyToOne(fetch = FetchType.EAGER, optional = false)
	@JoinColumn(name = "user_id", nullable = false)
	private User user;

	@Column(name = "purchase_date", nullable = false)
	private LocalDate purchaseDate;

	@Column(name = "supplier", length = 100)
	private String supplier;

	@Column(name = "brand", length = 100)
	private String brand;

	@Column(name = "item_name", nullable = false, length = 255)
	private String itemName;

	@Column(name = "quantity", nullable = false)
	private Integer quantity = 1;

	@Column(name = "purchase_price_jpy", nullable = false)
	private Integer purchasePriceJpy;

	@Column(name = "expected_sale_price_usd", precision = 12, scale = 2)
	private BigDecimal expectedSalePriceUsd;

	@Column(name = "asin", length = 20)
	private String asin;

	@Column(name = "sku", length = 64, unique = true)
	private String sku;

	@Column(name = "product_url_us", length = 1000)
	private String productUrlUs;

	@Column(name = "product_url_jp", length = 1000)
	private String productUrlJp;

	@Column(name = "kitamura_other", length = 1000)
	private String kitamuraOther;

	@Column(name = "memo", length = 2000)
	private String memo;

	@Column(name = "sold", nullable = false)
	private Boolean sold = Boolean.FALSE;

	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	@Column(name = "updated_at", nullable = false)
	private LocalDateTime updatedAt;

	@PrePersist
	void onCreate() {
		LocalDateTime now = LocalDateTime.now();
		this.createdAt = now;
		this.updatedAt = now;
		applyDefaults();
	}

	@PreUpdate
	void onUpdate() {
		this.updatedAt = LocalDateTime.now();
		applyDefaults();
	}

	private void applyDefaults() {
		if (this.quantity == null) {
			this.quantity = 1;
		}
		if (this.sold == null) {
			this.sold = Boolean.FALSE;
		}
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public User getUser() {
		return user;
	}

	public void setUser(User user) {
		this.user = user;
	}

	@JsonProperty("userId")
	public Long getUserId() {
		return user != null ? user.getId() : null;
	}

	@JsonProperty("ownerName")
	public String getOwnerName() {
		return user != null ? user.getDisplayName() : null;
	}

	public LocalDate getPurchaseDate() {
		return purchaseDate;
	}

	public void setPurchaseDate(LocalDate purchaseDate) {
		this.purchaseDate = purchaseDate;
	}

	public String getSupplier() {
		return supplier;
	}

	public void setSupplier(String supplier) {
		this.supplier = supplier;
	}

	public String getBrand() {
		return brand;
	}

	public void setBrand(String brand) {
		this.brand = brand;
	}

	public String getItemName() {
		return itemName;
	}

	public void setItemName(String itemName) {
		this.itemName = itemName;
	}

	public Integer getQuantity() {
		return quantity;
	}

	public void setQuantity(Integer quantity) {
		this.quantity = quantity;
	}

	public Integer getPurchasePriceJpy() {
		return purchasePriceJpy;
	}

	public void setPurchasePriceJpy(Integer purchasePriceJpy) {
		this.purchasePriceJpy = purchasePriceJpy;
	}

	public BigDecimal getExpectedSalePriceUsd() {
		return expectedSalePriceUsd;
	}

	public void setExpectedSalePriceUsd(BigDecimal expectedSalePriceUsd) {
		this.expectedSalePriceUsd = expectedSalePriceUsd;
	}

	public String getAsin() {
		return asin;
	}

	public void setAsin(String asin) {
		this.asin = asin;
	}

	public String getSku() {
		return sku;
	}

	public void setSku(String sku) {
		this.sku = sku;
	}

	public String getProductUrlUs() {
		return productUrlUs;
	}

	public void setProductUrlUs(String productUrlUs) {
		this.productUrlUs = productUrlUs;
	}

	public String getProductUrlJp() {
		return productUrlJp;
	}

	public void setProductUrlJp(String productUrlJp) {
		this.productUrlJp = productUrlJp;
	}

	public String getKitamuraOther() {
		return kitamuraOther;
	}

	public void setKitamuraOther(String kitamuraOther) {
		this.kitamuraOther = kitamuraOther;
	}

	public String getMemo() {
		return memo;
	}

	public void setMemo(String memo) {
		this.memo = memo;
	}

	public Boolean getSold() {
		return sold;
	}

	public void setSold(Boolean sold) {
		this.sold = sold;
	}

	public LocalDateTime getCreatedAt() {
		return createdAt;
	}

	public LocalDateTime getUpdatedAt() {
		return updatedAt;
	}
}
