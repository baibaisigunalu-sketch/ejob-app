package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.backend.controller.AuthController;
import com.example.backend.controller.AuthController.LoginRequest;
import com.example.backend.controller.AuthController.LoginResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class AuthControllerTests {

	@Autowired
	private AuthController authController;

	@Test
	void loginSucceedsWithSeededAdminUsernameAndDemoEmail() {
		LoginResponse admin = authController.login(new LoginRequest("admin", "admin1234"));
		assertThat(admin.username()).isEqualTo("admin");
		assertThat(admin.role()).isEqualTo("ADMIN");

		LoginResponse demo = authController.login(new LoginRequest("demo@ejob-app.local", "demo1234"));
		assertThat(demo.username()).isEqualTo("demo");
		assertThat(demo.role()).isEqualTo("USER");
	}

	@Test
	void loginRejectsWrongPasswordWithUnauthorized() {
		assertThatThrownBy(() -> authController.login(new LoginRequest("admin", "wrongpass")))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.UNAUTHORIZED);
	}
}
