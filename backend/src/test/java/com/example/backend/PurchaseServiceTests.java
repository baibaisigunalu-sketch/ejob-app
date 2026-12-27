package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.backend.controller.PurchaseController.PurchaseRequest;
import com.example.backend.entity.Purchase;
import com.example.backend.service.PurchaseService;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class PurchaseServiceTests {

	@Autowired
	private PurchaseService purchaseService;

	@Test
	void decrementingQuantityToZeroMarksSoldAndRestoringFromZeroUnmarksSold() {
		Purchase created = purchaseService.create(new PurchaseRequest(
				LocalDate.of(2026, 12, 20),
				"カメラのキタムラ",
				"Nikon",
				"Service Test Lens",
				1,
				12000,
				new BigDecimal("150.00"),
				"B09SERV001",
				"SVC-LENS-001",
				null,
				null,
				null,
				null,
				false));

		Purchase zeroed = purchaseService.adjustQuantity(created.getId(), -1, null);
		assertThat(zeroed.getQuantity()).isEqualTo(0);
		assertThat(zeroed.getSold()).isTrue();

		Purchase restored = purchaseService.adjustQuantity(created.getId(), 1, null);
		assertThat(restored.getQuantity()).isEqualTo(1);
		assertThat(restored.getSold()).isFalse();
	}

	@Test
	void invalidMonthThrowsBadRequest() {
		assertThatThrownBy(() -> purchaseService.list(2026, 13, null))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.BAD_REQUEST);
	}
}
