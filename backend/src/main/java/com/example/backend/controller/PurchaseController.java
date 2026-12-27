package com.example.backend.controller;

import com.example.backend.entity.Purchase;
import com.example.backend.service.PurchaseService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/purchases")
@CrossOrigin(origins = "*")
public class PurchaseController {

	private final PurchaseService purchaseService;

	public PurchaseController(PurchaseService purchaseService) {
		this.purchaseService = purchaseService;
	}

	@GetMapping
	public List<Purchase> list(
			@RequestParam(required = false) Integer year,
			@RequestParam(required = false) Integer month,
			@RequestParam(required = false) String q) {
		return purchaseService.list(year, month, q);
	}

	@GetMapping("/{id}")
	public Purchase getById(@PathVariable Long id) {
		return purchaseService.getById(id);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public Purchase create(@Valid @RequestBody PurchaseRequest request) {
		return purchaseService.create(request);
	}

	@PutMapping("/{id}")
	public Purchase update(@PathVariable Long id, @Valid @RequestBody PurchaseRequest request) {
		return purchaseService.update(id, request);
	}

	@PatchMapping("/{id}/sold")
	public Purchase toggleSold(@PathVariable Long id, @RequestBody(required = false) SoldRequest request) {
		Boolean sold = request != null ? request.sold() : null;
		return purchaseService.toggleSold(id, sold);
	}

	@PatchMapping("/{id}/quantity")
	public Purchase adjustQuantity(@PathVariable Long id, @RequestBody QuantityRequest request) {
		return purchaseService.adjustQuantity(id, request.delta(), request.quantity());
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		purchaseService.delete(id);
	}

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

	public record SoldRequest(Boolean sold) {
	}

	public record QuantityRequest(Integer delta, Integer quantity) {
	}
}
