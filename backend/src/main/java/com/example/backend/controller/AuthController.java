package com.example.backend.controller;

import com.example.backend.entity.User;
import com.example.backend.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

	private final UserRepository userRepository;

	public AuthController(UserRepository userRepository) {
		this.userRepository = userRepository;
	}

	@PostMapping("/login")
	public LoginResponse login(@Valid @RequestBody LoginRequest request) {
		String identifier = request.username().trim();
		User user = userRepository.findByUsername(identifier)
				.or(() -> userRepository.findByEmail(identifier))
				.orElseThrow(() -> new ResponseStatusException(
						HttpStatus.UNAUTHORIZED, "ユーザー名またはパスワードが正しくありません"));

		if (!Boolean.TRUE.equals(user.getEnabled())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "このアカウントは無効化されています");
		}

		byte[] expectedHash = user.getPasswordHash().getBytes(StandardCharsets.UTF_8);
		byte[] actualHash = sha256Hex(request.password()).getBytes(StandardCharsets.UTF_8);
		if (!MessageDigest.isEqual(expectedHash, actualHash)) {
			throw new ResponseStatusException(
					HttpStatus.UNAUTHORIZED, "ユーザー名またはパスワードが正しくありません");
		}

		return new LoginResponse(
				user.getId(),
				user.getUsername(),
				user.getEmail(),
				user.getDisplayName(),
				user.getRole());
	}

	private static String sha256Hex(String input) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(hash);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("SHA-256 algorithm not available", e);
		}
	}

	public record LoginRequest(
			@NotBlank String username,
			@NotBlank String password) {
	}

	public record LoginResponse(
			Long id,
			String username,
			String email,
			String displayName,
			String role) {
	}
}
