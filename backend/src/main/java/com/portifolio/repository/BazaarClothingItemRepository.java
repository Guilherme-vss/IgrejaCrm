package com.portifolio.repository;

import com.portifolio.model.BazaarClothingItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BazaarClothingItemRepository extends JpaRepository<BazaarClothingItem, Long> {

    List<BazaarClothingItem> findByActiveTrueOrderBySortOrderAscIdAsc();
}
