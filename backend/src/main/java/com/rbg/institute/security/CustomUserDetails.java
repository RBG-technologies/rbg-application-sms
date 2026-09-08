package com.rbg.institute.security;

import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.User;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

@Getter
public class CustomUserDetails implements UserDetails {

    private final User user;
    private final Collection<? extends GrantedAuthority> authorities;

    public CustomUserDetails(User user) {
        this.user = user;
        this.authorities = buildAuthorities(user);
    }

    private static Collection<? extends GrantedAuthority> buildAuthorities(User user) {
        Set<GrantedAuthority> authoritySet = new HashSet<>();
        if (user.getRoles() != null) {
            for (Role role : user.getRoles()) {
                // Add Role authority (e.g. ROLE_SUPER_ADMIN, ROLE_TRAINER)
                authoritySet.add(new SimpleGrantedAuthority("ROLE_" + role.getRoleName()));
                
                // Add Granular Permission authorities (e.g. STUDENT_VIEW, BATCH_CREATE)
                if (role.getPermissions() != null) {
                    role.getPermissions().forEach(permission ->
                        authoritySet.add(new SimpleGrantedAuthority(permission.getPermissionName()))
                    );
                }
            }
        }
        return authoritySet;
    }

    public Long getId() {
        return user.getId();
    }

    public String getFullName() {
        return user.getFullName();
    }

    public String getEmail() {
        return user.getEmail();
    }

    @Override
    public String getPassword() {
        return user.getPasswordHash();
    }

    @Override
    public String getUsername() {
        return user.getUsername();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return Boolean.TRUE.equals(user.getActive());
    }
}
