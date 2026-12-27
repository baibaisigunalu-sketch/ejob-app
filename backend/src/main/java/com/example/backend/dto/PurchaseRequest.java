package com.example.backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record PurchaseRequest(
		@NotNull LocalDate purchaseDate,
		@Size(max = 100) String supplier,
		@Size(max = 100) String brand,
		@NotBlank @Size(max = 255) String itemName,
		@Min(0) Integer quantity,
		@NotNull @Min(0) Integer purchasePriceJpy,
		@DecimalMin("0.00") BigDecimal expectedSalePriceUsd,
		@Pattern(regexp = "^$|^[A-Za-z0-9]{10}$", message = "ASINは英数字10桁で入力してください") String asin,
		@Size(max = 64) String sku,
		@Size(max = 1000) String productUrlUs,
		@Size(max = 1000) String productUrlJp,
		@Size(max = 1000) String kitamuraOther,
		@Size(max = 2000) String memo,
		Boolean sold) {
}
