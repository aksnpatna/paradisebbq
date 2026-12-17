package com.paradisethebarbeque.app.model

import androidx.annotation.DrawableRes

enum class MenuCategory(val label: String) {
    FROM_THE_GRILL("From the Grill"),
    STARTERS("Starters"),
    MAINS_AND_BIRYANI("Mains & Biryani"),
    CHINESE("Chinese"),
    BREADS_AND_RICE("Breads & Rice"),
    DESSERTS_AND_DRINKS("Desserts & Drinks")
}

data class MenuItem(
    val id: String,
    val name: String,
    val description: String,
    val category: MenuCategory,
    val isVeg: Boolean,
    val priceInr: Int,
    val includedInBuffet: Boolean = true,
    val badge: String? = null,
    @DrawableRes val imageRes: Int? = null
)

data class BuffetPackage(
    val id: String,
    val tag: String,
    val title: String,
    val priceRange: String,
    val isVeg: Boolean,
    val highlights: List<String>
)

data class GalleryPhoto(
    val id: String,
    val caption: String,
    val subtitle: String,
    @DrawableRes val imageRes: Int
)

data class ReviewHighlight(
    val title: String,
    val body: String
)

data class DayHours(
    val dayOfWeekCalendar: Int,
    val dayName: String,
    val hours: String
)

data class OfferItem(
    val id: String,
    val badge: String,
    val title: String,
    val description: String,
    val validity: String
)

data class SavedBooking(
    val id: String,
    val guestName: String,
    val mobile: String,
    val date: String,
    val time: String,
    val guests: String,
    val occasion: String,
    val buffetPreference: String,
    val notes: String
)
