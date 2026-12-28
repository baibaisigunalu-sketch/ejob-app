package com.example.backend.service;

import com.example.backend.dto.PurchaseRequest;
import com.example.backend.entity.Purchase;
import com.example.backend.entity.User;
import com.example.backend.repository.PurchaseRepository;
import com.example.backend.repository.UserRepository;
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
	private final UserRepository userRepository;

	public PurchaseService(PurchaseRepository purchaseRepository, UserRepository userRepository) {
		this.purchaseRepository = purchaseRepository;
		this.userRepository = userRepository;
	}

	public List<Purchase> list(Integer year, Integer month, String q) {
		LocalDate start = null;
		LocalDate end = null;
		if (year != null && month != null) {
			if (month < 1 || month > 12) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "month must be between 1 and 12");
			}
			YearMonth ym = YearMonth.of(year, month);
			start = ym.atDay(1);
			end = ym.atEndOfMonth();
		} else if (year != null) {
			start = LocalDate.of(year, 1, 1);
			end = LocalDate.of(year, 12, 31);
		}

		String keyword = trimToNull(q);
		if (keyword == null && start == null) {
			return purchaseRepository.findAllByOrderByPurchaseDateDescIdDesc();
		}
		if (keyword == null) {
			return purchaseRepository.findByPurchaseDateBetweenOrderByPurchaseDateDescIdDesc(start, end);
		}
		return purchaseRepository.search(start, end, keyword);
	}

	public List<Purchase> listByUser(Long userId) {
		return purchaseRepository.findByUserIdOrderByPurchaseDateDescIdDesc(userId);
	}

	public Purchase getById(Long id) {
		return findOrThrow(id);
	}

	@Transactional
	public Purchase create(PurchaseRequest request) {
		return create(request, null);
	}

	@Transactional
	public Purchase create(PurchaseRequest request, Long userId) {
		String normalizedSku = trimToNull(request.sku());
		if (normalizedSku != null && purchaseRepository.existsBySku(normalizedSku)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "同じSKUが既に登録されています: " + normalizedSku);
		}
		User owner = resolveOwner(userId);
		Purchase purchase = new Purchase();
		purchase.setUser(owner);
		applyRequest(purchase, request);
		return purchaseRepository.save(purchase);
	}

	@Transactional
	public Purchase update(Long id, PurchaseRequest request) {
		Purchase purchase = findOrThrow(id);
		String normalizedSku = trimToNull(request.sku());
		if (normalizedSku != null && purchaseRepository.existsBySkuAndIdNot(normalizedSku, id)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "同じSKUが既に登録されています: " + normalizedSku);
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

	private User resolveOwner(Long userId) {
		if (userId != null) {
			return userRepository.findById(userId)
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found: " + userId));
		}
		return userRepository.findByUsername("admin")
				.or(() -> userRepository.findAll().stream().findFirst())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "登録ユーザーが存在しません"));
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
}
