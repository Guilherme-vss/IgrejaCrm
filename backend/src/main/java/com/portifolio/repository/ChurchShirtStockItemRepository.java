package com.portifolio.repository;

import com.portifolio.model.ChurchShirtStockItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChurchShirtStockItemRepository extends JpaRepository<ChurchShirtStockItem, Long> {

    List<ChurchShirtStockItem> findByActiveTrueOrderBySortOrderAscIdAsc();
}
