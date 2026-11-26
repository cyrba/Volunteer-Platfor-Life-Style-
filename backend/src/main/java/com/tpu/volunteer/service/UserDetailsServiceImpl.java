
package com.tpu.volunteer.service;

import com.tpu.volunteer.entity.User;
import com.tpu.volunteer.repository.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    public UserDetailsServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }
    @Override
    public UserDetails loadUserByUsername(String userId)
            throws UsernameNotFoundException {

        Long id;

        try {
            id = Long.parseLong(userId);
        } catch (NumberFormatException exception) {
            throw new UsernameNotFoundException("Некорректный ID пользователя");
        }
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new UsernameNotFoundException("Пользователь не найден"));
        return new org.springframework.security.core.userdetails.User(
                user.getId().toString(),
                user.getPasswordHash() != null ? user.getPasswordHash() : "",
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole()))
        );
    }
}
