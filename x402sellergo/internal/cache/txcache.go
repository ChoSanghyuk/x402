package cache

type TxStatus uint8

const (
	TxStatusEmpty TxStatus = iota
	TxStatusCreated
	TxStatusSettled
	TxStatusUsed
)

var InMemoryTxMap = make(map[string]TxStatus)
