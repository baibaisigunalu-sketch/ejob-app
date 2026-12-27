package com.example.backend.service;

import com.example.backend.controller.PurchaseController.PurchaseRequest;
import com.example.backend.entity.Purchase;
import com.example.backend.repository.PurchaseRepository;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class PurchaseService {

	private final PurchaseRepository purchaseRepository;

	public PurchaseService(PurchaseRepository purchaseRepository) {
		this.purchaseRepository = purchaseRepository;
	}

	public List<Purchase> list(Integer year, Integer month, String q) {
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

	public Purchase getById(Long id) {
		return findOrThrow(id);
	}

	@Transactional
	public Purchase create(PurchaseRequest request) {
		String normalizedSku = trimToNull(request.sku());
		if (normalizedSku != null && !purchaseRepository.findBySku(normalizedSku).isEmpty()) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "同じSKUが既に登録されています: " + normalizedSku);
		}
		Purchase purchase = new Purchase();
		applyRequest(purchase, request);
		return purchaseRepository.save(purchase);
	}

	@Transactional
	public Purchase update(Long id, PurchaseRequest request) {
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

	@Transactional
	public Purchase toggleSold(Long id, Boolean sold) {
		Purchase purchase = findOrThrow(id);
		boolean nextSold = sold != null ? sold : !Boolean.TRUE.equals(purchase.getSold());
		purchase.setSold(nextSold);
		return purchaseRepository.save(purchase);
	}

	@Transactional
	public Purchase adjustQuantity(Long id, Integer delta, Integer quantity) {
		Purchase purchase = findOrThrow(id);
		int current = purchase.getQuantity() == null ? 0 : purchase.getQuantity();
		int next;
		if (quantity != null) {
			next = Math.max(0, quantity);
		} else if (delta != null) {
			next = Math.max(0, current + delta);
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

	@Transactional
	public void delete(Long id) {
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
}
