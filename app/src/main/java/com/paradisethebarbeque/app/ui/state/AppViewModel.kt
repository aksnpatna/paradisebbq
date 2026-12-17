package com.paradisethebarbeque.app.ui.state

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.paradisethebarbeque.app.data.RestaurantData
import com.paradisethebarbeque.app.model.GalleryPhoto
import com.paradisethebarbeque.app.model.MenuCategory
import com.paradisethebarbeque.app.model.MenuItem
import com.paradisethebarbeque.app.model.SavedBooking
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID

data class ParadiseUiState(
    val selectedCategory: MenuCategory = MenuCategory.FROM_THE_GRILL,
    val vegOnly: Boolean = false,
    val searchQuery: String = "",
    val cartQuantities: Map<String, Int> = emptyMap(),
    val isRestaurantSaved: Boolean = false,
    val savedBookings: List<SavedBooking> = emptyList(),
    val activeGalleryPhoto: GalleryPhoto? = null,
    val dataVersion: Int = 0
) {
    val totalCartItems: Int
        get() = cartQuantities.values.sum()

    val cartSubtotalInr: Int
        get() = cartQuantities.entries.sumOf { (id, qty) ->
            val item = RestaurantData.fullMenu.find { it.id == id }
                ?: RestaurantData.signatureDishes.find { it.id == id }
            (item?.priceInr ?: 0) * qty
        }

    fun cartItemsList(): List<Pair<MenuItem, Int>> = cartQuantities.mapNotNull { (id, qty) ->
        if (qty <= 0) return@mapNotNull null
        val item = RestaurantData.fullMenu.find { it.id == id }
            ?: RestaurantData.signatureDishes.find { it.id == id }
        item?.let { it to qty }
    }
}

class AppViewModel(application: Application) : AndroidViewModel(application) {

    private val prefs = application.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private val _uiState = MutableStateFlow(
        ParadiseUiState(
            isRestaurantSaved = prefs.getBoolean(KEY_SAVED, false),
            savedBookings = loadSavedBookings(),
            dataVersion = RestaurantData.dataVersion.value
        )
    )
    val uiState: StateFlow<ParadiseUiState> = _uiState.asStateFlow()

    init {
        viewModelScope.launch {
            RestaurantData.dataVersion.collect { version ->
                _uiState.update { it.copy(dataVersion = version) }
            }
        }
        viewModelScope.launch {
            RestaurantData.refreshFromRemote(application)
        }
    }

    fun selectCategory(category: MenuCategory) {
        _uiState.update { it.copy(selectedCategory = category) }
    }

    fun toggleVegOnly() {
        _uiState.update { it.copy(vegOnly = !it.vegOnly) }
    }

    fun updateSearchQuery(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
    }

    fun addToCart(itemId: String) {
        _uiState.update { state ->
            val current = state.cartQuantities[itemId] ?: 0
            state.copy(cartQuantities = state.cartQuantities + (itemId to (current + 1)))
        }
    }

    fun decrementFromCart(itemId: String) {
        _uiState.update { state ->
            val current = state.cartQuantities[itemId] ?: 0
            val updated = if (current <= 1) {
                state.cartQuantities - itemId
            } else {
                state.cartQuantities + (itemId to (current - 1))
            }
            state.copy(cartQuantities = updated)
        }
    }

    fun clearCart() {
        _uiState.update { it.copy(cartQuantities = emptyMap()) }
    }

    fun toggleSavedRestaurant() {
        val next = !_uiState.value.isRestaurantSaved
        prefs.edit().putBoolean(KEY_SAVED, next).apply()
        _uiState.update { it.copy(isRestaurantSaved = next) }
    }

    fun openGalleryPhoto(photo: GalleryPhoto) {
        _uiState.update { it.copy(activeGalleryPhoto = photo) }
    }

    fun closeGalleryPhoto() {
        _uiState.update { it.copy(activeGalleryPhoto = null) }
    }

    fun saveBooking(
        guestName: String,
        mobile: String,
        date: String,
        time: String,
        guests: String,
        occasion: String,
        buffetPreference: String,
        notes: String
    ): SavedBooking {
        val booking = SavedBooking(
            id = UUID.randomUUID().toString(),
            guestName = guestName.trim(),
            mobile = mobile.trim(),
            date = date.trim(),
            time = time.trim(),
            guests = guests,
            occasion = occasion,
            buffetPreference = buffetPreference,
            notes = notes.trim()
        )
        val updated = listOf(booking) + _uiState.value.savedBookings.take(9)
        persistBookings(updated)
        _uiState.update { it.copy(savedBookings = updated) }
        return booking
    }

    fun deleteBooking(id: String) {
        val updated = _uiState.value.savedBookings.filterNot { it.id == id }
        persistBookings(updated)
        _uiState.update { it.copy(savedBookings = updated) }
    }

    fun clearAllLocalData() {
        prefs.edit().remove(KEY_SAVED).remove(KEY_BOOKINGS).apply()
        _uiState.update {
            it.copy(
                isRestaurantSaved = false,
                savedBookings = emptyList(),
                cartQuantities = emptyMap()
            )
        }
    }

    private fun persistBookings(bookings: List<SavedBooking>) {
        val encoded = bookings.joinToString(RECORD_SEP) { b ->
            listOf(
                b.id, b.guestName, b.mobile, b.date, b.time,
                b.guests, b.occasion, b.buffetPreference, b.notes
            ).joinToString(FIELD_SEP) { it.replace(FIELD_SEP, " ").replace(RECORD_SEP, " ") }
        }
        prefs.edit().putString(KEY_BOOKINGS, encoded).apply()
    }

    private fun loadSavedBookings(): List<SavedBooking> {
        val raw = prefs.getString(KEY_BOOKINGS, "").orEmpty()
        if (raw.isBlank()) return emptyList()
        return raw.split(RECORD_SEP).mapNotNull { record ->
            val parts = record.split(FIELD_SEP)
            if (parts.size < 9) null
            else SavedBooking(
                id = parts[0],
                guestName = parts[1],
                mobile = parts[2],
                date = parts[3],
                time = parts[4],
                guests = parts[5],
                occasion = parts[6],
                buffetPreference = parts[7],
                notes = parts[8]
            )
        }
    }

    companion object {
        private const val PREFS_NAME = "paradise_bbq_prefs"
        private const val KEY_SAVED = "restaurant_saved"
        private const val KEY_BOOKINGS = "saved_bookings"
        private const val FIELD_SEP = "\u001F"
        private const val RECORD_SEP = "\u001E"
    }
}
