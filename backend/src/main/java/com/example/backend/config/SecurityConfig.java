package com.example.backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
		http
				// CSRF 対策を無効化せず、React SPA 向けに csrf.spa() で Cookie (XSRF-TOKEN) 配布を設定
				.csrf(csrf -> csrf
						.spa()
						.ignoringRequestMatchers("/h2-console/**"))
				// 毎リクエストで遅延 CSRF トークンを解決し、XSRF-TOKEN Cookie を確実にクライアントへ配布
				.addFilterAfter(new CsrfCookieFilter(), BasicAuthenticationFilter.class)
				.headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
				.formLogin(AbstractHttpConfigurer::disable)
				.httpBasic(AbstractHttpConfigurer::disable)
				.logout(AbstractHttpConfigurer::disable)
				.authorizeHttpRequests(auth -> auth
						.requestMatchers(
								"/api/csrf",
								"/api/auth/login",
								"/api/auth/logout",
								"/api/auth/me",
								"/actuator/health",
								"/h2-console/**")
						.permitAll()
						// 仕入れ台帳・棚卸し管理 API は認証済みユーザーのみ利用可能
						.requestMatchers("/api/purchases/**")
						.authenticated()
						.anyRequest()
						.permitAll())
				.exceptionHandling(ex -> ex
						.authenticationEntryPoint((request, response, authException) -> {
							response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
							response.setCharacterEncoding(StandardCharsets.UTF_8.name());
							response.setContentType(MediaType.APPLICATION_JSON_VALUE);
							response.getWriter().write("{\"message\":\"ログインが必要です\"}");
						})
						.accessDeniedHandler((request, response, accessDeniedException) -> {
							response.setStatus(HttpServletResponse.SC_FORBIDDEN);
							response.setCharacterEncoding(StandardCharsets.UTF_8.name());
							response.setContentType(MediaType.APPLICATION_JSON_VALUE);
							response.getWriter().write(
									"{\"message\":\"リクエストが拒否されました（CSRFトークンまたはアクセス権限を確認してください）\"}");
						}));

		return http.build();
	}

	private static final class CsrfCookieFilter extends OncePerRequestFilter {
		@Override
		protected void doFilterInternal(
				HttpServletRequest request,
				HttpServletResponse response,
				FilterChain filterChain) throws ServletException, IOException {
			CsrfToken csrfToken = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
			if (csrfToken != null) {
				// DeferredCsrfToken を解決して XSRF-TOKEN Cookie を出力させる
				csrfToken.getToken();
			}
			filterChain.doFilter(request, response);
		}
	}
}
