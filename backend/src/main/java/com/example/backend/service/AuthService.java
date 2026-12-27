package com.example.backend.service;

import com.example.backend.controller.AuthController.LoginResponse;
import com.example.backend.entity.User;
import com.example.backend.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class AuthService {

	private final UserRepository userRepository;

	public AuthService(UserRepository userRepository) {
		this.userRepository = userRepository;
	}

	public LoginResponse login(String usernameOrEmail, String rawPassword) {
		String identifier = usernameOrEmail.trim();
		User user = userRepository.findByUsername(identifier)
				.or(() -> userRepository.findByEmail(identifier))
				.orElseThrow(() -> new ResponseStatusException(
						HttpStatus.UNAUTHORIZED, "ユーザー名またはパスワードが正しくありません"));

		if (!Boolean.TRUE.equals(user.getEnabled())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "このアカウントは無効化されています");
		}

		byte[] expectedHash = user.getPasswordHash().getBytes(StandardCharsets.UTF_8);
		byte[] actualHash = sha256Hex(rawPassword).getBytes(StandardCharsets.UTF_8);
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
}
