package com.seller.x402.filter;

public enum TxStatus {
    EMPTY,
    PROCESS,
    USED;

    public TxStatus next() {
        return switch (this) {
            case EMPTY -> PROCESS;
            case PROCESS -> USED;
            case USED -> USED;
        };
    }
    
}


