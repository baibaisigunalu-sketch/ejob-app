package com.example.backend.controller;

import com.example.backend.entity.Purchase;
import com.example.backend.repository.PurchaseRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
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
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/purchases")
@CrossOrigin(origins = "*")
public class PurchaseController {

	private final PurchaseRepository purchaseRepository;

	public PurchaseController(PurchaseRepository purchaseRepository) {
		this.purchaseRepository = purchaseRepository;
	}

	@GetMapping
	public List<Purchase> list(
			@RequestParam(required = false) Integer year,
			@RequestParam(required = false) Integer month,
			@RequestParam(required = false) String q) {
		List<Purchase> items;
		if (year != null && month != null) {
			if (month < 1 || month > 12) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "month must be between 1 and 12");
			}
			YearMonth ym = YearMonth.of(year, month);
			items = purchaseRepository.findByPurchaseDateBetweenOrderByPurchaseDateDescIdDesc(
					ym.atDay(1), ym.atEndOfMonth());
		} else if (year != null) {
			items = purchaseRepository.findByPurchaseDateBetweenOrderByPurchaseDateDescIdDesc(
					LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31));
		} else {
			items = purchaseRepository.findAllByOrderByPurchaseDateDescIdDesc();
		}

		if (q != null && !q.isBlank()) {
			String needle = q.trim().toLowerCase();
			return items.stream()
					.filter(p -> containsIgnoreCase(p.getItemName(), needle)
							|| containsIgnoreCase(p.getBrand(), needle)
							|| containsIgnoreCase(p.getSupplier(), needle)
							|| containsIgnoreCase(p.getAsin(), needle)
							|| containsIgnoreCase(p.getSku(), needle)
							|| containsIgnoreCase(p.getMemo(), needle)
							|| containsIgnoreCase(p.getKitamuraOther(), needle))
					.toList();
		}
		return items;
	}

	@GetMapping("/{id}")
	public Purchase getById(@PathVariable Long id) {
		return findOrThrow(id);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public Purchase create(@Valid @RequestBody PurchaseRequest request) {
		String normalizedSku = trimToNull(request.sku());
		if (normalizedSku != null && !purchaseRepository.findBySku(normalizedSku).isEmpty()) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "同じSKUが既に登録されています: " + normalizedSku);
		}
		Purchase purchase = new Purchase();
		applyRequest(purchase, request);
		return purchaseRepository.save(purchase);
	}

	@PutMapping("/{id}")
	public Purchase update(@PathVariable Long id, @Valid @RequestBody PurchaseRequest request) {
		Purchase purchase = findOrThrow(id);
		String normalizedSku = trimToNull(request.sku());
		if (normalizedSku != null) {
			boolean duplicate = purchaseRepository.findBySku(normalizedSku).stream()
					.anyMatch(existing -> !existing.getId().equals(id));
			if (duplicate) {
				throw new ResponseStatusException(HttpStatus.CONFLICT, "同じSKUが既に登録されています: " + normalizedSku);
			}
		}
		applyRequest(purchase, request);
		return purchaseRepository.save(purchase);
	}

	@PatchMapping("/{id}/sold")
	public Purchase toggleSold(@PathVariable Long id, @RequestBody(required = false) SoldRequest request) {
		Purchase purchase = findOrThrow(id);
		boolean nextSold = (request != null && request.sold() != null)
				? request.sold()
				: !Boolean.TRUE.equals(purchase.getSold());
		purchase.setSold(nextSold);
		return purchaseRepository.save(purchase);
	}

	@PatchMapping("/{id}/quantity")
	public Purchase adjustQuantity(@PathVariable Long id, @RequestBody QuantityRequest request) {
		Purchase purchase = findOrThrow(id);
		int current = purchase.getQuantity() == null ? 0 : purchase.getQuantity();
		int next;
		if (request.quantity() != null) {
			next = Math.max(0, request.quantity());
		} else if (request.delta() != null) {
			next = Math.max(0, current + request.delta());
		} else {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "delta or quantity is required");
		}
		purchase.setQuantity(next);
		if (next == 0) {
			purchase.setSold(true);
		} else if (current == 0 && next > 0) {
			purchase.setSold(false);
		}
		return purchaseRepository.save(purchase);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		Purchase purchase = findOrThrow(id);
		purchaseRepository.delete(purchase);
	}

	private Purchase findOrThrow(Long id) {
		return purchaseRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Purchase not found: " + id));
	}

	private void applyRequest(Purchase target, PurchaseRequest req) {
		target.setPurchaseDate(req.purchaseDate());
		target.setSupplier(trimToNull(req.supplier()));
		target.setBrand(trimToNull(req.brand()));
		target.setItemName(req.itemName().trim());
		target.setQuantity(req.quantity() == null ? 1 : req.quantity());
		target.setPurchasePriceJpy(req.purchasePriceJpy());
		target.setExpectedSalePriceUsd(req.expectedSalePriceUsd());
		target.setAsin(trimToNull(req.asin()));
		target.setSku(trimToNull(req.sku()));
		target.setProductUrlUs(trimToNull(req.productUrlUs()));
		target.setProductUrlJp(trimToNull(req.productUrlJp()));
		target.setKitamuraOther(trimToNull(req.kitamuraOther()));
		target.setMemo(trimToNull(req.memo()));
		if (req.sold() != null) {
			target.setSold(req.sold());
		} else if (target.getSold() == null) {
			target.setSold(false);
		}
	}

	private static String trimToNull(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}

	private static boolean containsIgnoreCase(String value, String needle) {
		return value != null && value.toLowerCase().contains(needle);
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
