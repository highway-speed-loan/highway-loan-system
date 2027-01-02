package com.highspeedloan.backend.customer;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/customers")
@PreAuthorize("hasAnyRole('OWNER','STAFF')")
class CustomerDirectoryController {
    private final CustomerDirectory directory;

    CustomerDirectoryController(CustomerDirectory directory) {
        this.directory = directory;
    }

    @GetMapping
    public List<CustomerDirectory.Row> list(@RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "all") String filter,
            @RequestParam(defaultValue = "id") String sort,
            @RequestParam(defaultValue = "asc") String direction) {
        var range = CustomerFilter.parse(filter);
        String field = switch (sort) {
            case "id", "customerId" -> "id";
            case "name" -> "name";
            case "date", "registeredDate" -> "date";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown customer sort");
        };
        String order = switch (direction) {
            case "asc" -> field;
            case "desc" -> "-" + field;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid direction");
        };
        return directory.list(q, range.minimum(), range.maximum(), order);
    }
}
