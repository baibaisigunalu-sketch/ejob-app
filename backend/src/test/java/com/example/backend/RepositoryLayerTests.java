package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.backend.entity.Purchase;
import com.example.backend.repository.PurchaseRepository;
import com.example.backend.repository.UserRepository;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class RepositoryLayerTests {

	@Autowired
	private PurchaseRepository purchaseRepository;

	@Autowired
	private UserRepository userRepository;

	@Test
	void purchaseRepositorySearchAndExistenceQueriesWork() {
		List<Purchase> nikonDec2026 = purchaseRepository.search(
				LocalDate.of(2026, 12, 1),
				LocalDate.of(2026, 12, 31),
				"nikon");
		assertThat(nikonDec2026).hasSize(1);
		assertThat(nikonDec2026.getFirst().getSku()).isEqualTo("NK-FM2-BK-032");

		List<Purchase> soldItems = purchaseRepository.findBySoldOrderByPurchaseDateDescIdDesc(true);
		assertThat(soldItems).hasSize(3);

		assertThat(purchaseRepository.existsBySku("NK-FM2-BK-032")).isTrue();
		assertThat(purchaseRepository.existsBySku("NON-EXISTENT")).isFalse();
		assertThat(purchaseRepository.existsBySkuAndIdNot("NK-FM2-BK-032", nikonDec2026.getFirst().getId())).isFalse();
	}

	@Test
	void userRepositoryLookupAndExistenceQueriesWork() {
		assertThat(userRepository.findByUsernameOrEmail("admin", "admin")).isPresent();
		assertThat(userRepository.findByUsernameOrEmail("demo@ejob-app.local", "demo@ejob-app.local")).isPresent();
		assertThat(userRepository.existsByUsername("admin")).isTrue();
		assertThat(userRepository.existsByEmail("demo@ejob-app.local")).isTrue();
		assertThat(userRepository.existsByUsername("unknown")).isFalse();
	}
}
