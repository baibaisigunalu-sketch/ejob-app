package com.example.backend.controller;

import com.example.backend.dto.LoginResponse;
import com.example.backend.dto.PurchaseRequest;
import com.example.backend.dto.QuantityRequest;
import com.example.backend.dto.SoldRequest;
import com.example.backend.entity.Purchase;
import com.example.backend.service.PurchaseService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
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
	public Purchase create(@Valid @RequestBody PurchaseRequest request, HttpServletRequest httpRequest) {
		Long sessionUserId = resolveSessionUserId(httpRequest);
		return purchaseService.create(request, sessionUserId);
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

	private static Long resolveSessionUserId(HttpServletRequest httpRequest) {
		if (httpRequest == null) {
			return null;
		}
		HttpSession session = httpRequest.getSession(false);
		if (session == null) {
			return null;
		}
		Object attr = session.getAttribute(AuthController.SESSION_USER_KEY);
		if (attr instanceof LoginResponse user) {
			return user.id();
		}
		return null;
	}
}
