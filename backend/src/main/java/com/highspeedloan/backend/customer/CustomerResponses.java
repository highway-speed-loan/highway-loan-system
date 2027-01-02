package com.highspeedloan.backend.customer;

import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

final class CustomerResponses {
    static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH);

    record Identity(String id, String initials, String name, String nic, String mobile, String email,
                    String street, String city, String district, String registeredDate, String branch,
                    String photoUrl) {}

    static Identity identity(Customer c) {
        String initials = Arrays.stream(c.fullName.split("\\s+")).limit(2)
                .map(s -> s.substring(0, s.offsetByCodePoints(0, 1)))
                .collect(Collectors.joining()).toUpperCase(Locale.ROOT);
        return new Identity(c.id, initials, c.fullName, c.nic, c.mobile, c.email, c.street, c.city,
                c.district, DATE.format(c.registeredDate), c.branch,
                c.photoKey == null ? null : "/api/admin/customers/" + c.id + "/photo");
    }
}
