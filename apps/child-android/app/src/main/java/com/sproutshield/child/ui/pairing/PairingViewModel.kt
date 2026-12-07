package com.sproutshield.child.ui.pairing

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.sproutshield.child.data.local.SecureStorage
import com.sproutshield.child.data.remote.model.PairResponse
import com.sproutshield.child.data.repository.ChildRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

/**
 * ViewModel backing the pairing screen.
 */
class PairingViewModel(application: Application) : AndroidViewModel(application) {

    private val repository = ChildRepository.getInstance(application)
    private val storage = SecureStorage.getInstance(application)

    private val _uiState = MutableStateFlow<PairingUiState>(PairingUiState.Initial)
    val uiState: StateFlow<PairingUiState> = _uiState.asStateFlow()

    /** True if the device has already been paired in a previous session. */
    val isAlreadyPaired: Boolean
        get() = storage.isPaired

    /**
     * Pair with the server using the parent-generated code.
     *
     * @param code 6-character pairing code
     * @param deviceName Human-readable name shown in the parent dashboard
     * @param useMockBackend If true, talk to the in-memory mock API instead of the real server
     * @param baseUrl Optional override of the backend base URL
     */
    fun pair(
        code: String,
        deviceName: String,
        useMockBackend: Boolean = false,
        baseUrl: String? = null
    ) {
        if (code.length < 6) {
            _uiState.value = PairingUiState.Error("O código deve ter pelo menos 6 caracteres")
            return
        }

        _uiState.value = PairingUiState.Loading
        storage.useMockBackend = useMockBackend
        baseUrl?.let { storage.baseUrl = it }

        viewModelScope.launch {
            val result = repository.pair(code.uppercase().trim(), deviceName.trim())
            result.fold(
                onSuccess = { response ->
                    _uiState.value = PairingUiState.Success(response)
                },
                onFailure = { error ->
                    _uiState.value = PairingUiState.Error(
                        error.localizedMessage ?: "Não foi possível associar. Tente novamente."
                    )
                }
            )
        }
    }

    fun resetError() {
        if (_uiState.value is PairingUiState.Error) {
            _uiState.value = PairingUiState.Initial
        }
    }
}

sealed class PairingUiState {
    object Initial : PairingUiState()
    object Loading : PairingUiState()
    data class Success(val response: PairResponse) : PairingUiState()
    data class Error(val message: String) : PairingUiState()
}
