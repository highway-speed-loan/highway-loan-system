package com.highspeedloan.backend.customer;

import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
record CustomerDirectory(JdbcClient jdbc) {
    static final int MAX_LOANS = 2;
    record Row(String id, String name, String nic, String mobile, String location,
               int activeLoans, int maxLoans) {}

    List<Row> list(String search, int minimum, int maximum, String order) {
        return jdbc.sql("""
                select c.id, c.full_name as name, c.nic, c.mobile, c.city as location,
                       coalesce(a.total, 0) as active_loans, :limit as max_loans
                from customers c left join (
                    select customer_id, count(*)::int as total from loans
                    where status <> 'SETTLED' group by customer_id
                ) a on a.customer_id = c.id
                where coalesce(a.total, 0) between :minimum and :maximum
                and (strpos(lower(c.full_name), lower(:q)) > 0 or strpos(lower(c.id), lower(:q)) > 0
                     or strpos(lower(c.nic), lower(:q)) > 0 or strpos(c.mobile, :mobile) > 0)
                order by
                case when :sort = 'name' then lower(c.full_name) end asc,
                case when :sort = '-name' then lower(c.full_name) end desc,
                case when :sort = 'date' then c.registered_date end asc,
                case when :sort = '-date' then c.registered_date end desc,
                case when :sort = '-id' then length(c.id) end desc,
                case when :sort = '-id' then c.id end desc, length(c.id), c.id
                """).param("limit", MAX_LOANS).param("minimum", minimum).param("maximum", maximum)
                .param("q", search.strip()).param("mobile", mobileSearch(search))
                .param("sort", order).query(Row.class).list();
    }

    private static String mobileSearch(String search) {
        String value = search.strip().replaceAll("[ -]", "");
        if (value.isEmpty()) return search.strip();
        return value.startsWith("+94") ? "0" + value.substring(3) : value;
    }
}
